package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

// 消息请求结构
type ChatRequest struct {
	Model    string    `json:"model"`
	Messages []Message `json:"messages"`
	Stream   bool      `json:"stream"`
}

// 消息结构
type Message struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

// 流式响应结构
type StreamResponse struct {
	ID      string `json:"id"`
	Object  string `json:"object"`
	Created int64  `json:"created"`
	Model   string `json:"model"`
	Choices []struct {
		Index        int `json:"index"`
		Delta        struct {
			Content string `json:"content"`
		} `json:"delta"`
		FinishReason interface{} `json:"finish_reason"`
	} `json:"choices"`
}

func main() {
	// 加载环境变量
	err := godotenv.Load()
	if err != nil {
		log.Println("No .env file found")
	}

	// 设置Gin模式
	if os.Getenv("GIN_MODE") == "release" {
		gin.SetMode(gin.ReleaseMode)
	}

	// 创建Gin引擎
	r := gin.Default()

	// 配置CORS
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// 注册认证路由
	registerAuthRoutes(r)

	// 聊天API路由
	r.POST("/api/chat/completions", handleChatCompletion)

	// 健康检查
	r.GET("/api/status", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	// 获取端口
	port := os.Getenv("PORT")
	if port == "" {
		port = "3000"
	}

	// 启动服务器
	log.Printf("Server starting on port %s...", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

func handleChatCompletion(c *gin.Context) {
	var req ChatRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if req.Stream {
		handleStreamResponse(c, req)
	} else {
		handleNonStreamResponse(c, req)
	}
}

func handleStreamResponse(c *gin.Context, req ChatRequest) {
	// 设置流式响应头
	c.Header("Content-Type", "text/event-stream")
	c.Header("Cache-Control", "no-cache")
	c.Header("Connection", "keep-alive")

	// 创建上下文用于取消
	ctx, cancel := context.WithCancel(c.Request.Context())
	defer cancel()

	// 模拟流式响应
	responseID := fmt.Sprintf("chatcmpl-%d", time.Now().UnixNano())
	created := time.Now().Unix()

	// 模拟生成回复
	responses := []string{
		"你好！",
		"我是你的AI助手，",
		"很高兴为你服务。",
		"请问有什么我可以帮助你的吗？",
	}

	for _, part := range responses {
		select {
		case <-ctx.Done():
			return
		default:
			// 构建流式响应
			streamResp := StreamResponse{
				ID:      responseID,
				Object:  "chat.completion.chunk",
				Created: created,
				Model:   req.Model,
				Choices: []struct {
					Index        int `json:"index"`
					Delta        struct {
						Content string `json:"content"`
					} `json:"delta"`
					FinishReason interface{} `json:"finish_reason"`
				}{
					{
						Index: 0,
						Delta: struct {
							Content string `json:"content"`
						}{Content: part},
						FinishReason: nil,
					},
				},
			}

			// 编码并发送响应
			data, err := json.Marshal(streamResp)
			if err != nil {
				log.Printf("Error marshaling stream response: %v", err)
				return
			}

			// 发送SSE格式的数据
			fmt.Fprintf(c.Writer, "data: %s\n\n", data)
			c.Writer.Flush()

			// 模拟延迟
			time.Sleep(500 * time.Millisecond)
		}
	}

	// 发送结束信号
	fmt.Fprintf(c.Writer, "data: [DONE]\n\n")
	c.Writer.Flush()
}

func handleNonStreamResponse(c *gin.Context, req ChatRequest) {
	// 模拟非流式响应
	response := gin.H{
		"id":      fmt.Sprintf("chatcmpl-%d", time.Now().UnixNano()),
		"object":  "chat.completion",
		"created": time.Now().Unix(),
		"model":   req.Model,
		"choices": []gin.H{
			{
				"index": 0,
				"message": gin.H{
					"role":    "assistant",
					"content": "你好！我是你的AI助手，很高兴为你服务。请问有什么我可以帮助你的吗？",
				},
				"finish_reason": "stop",
			},
		},
		"usage": gin.H{
			"prompt_tokens":     10,
			"completion_tokens": 20,
			"total_tokens":      30,
		},
	}

	c.JSON(http.StatusOK, response)
}
