import React, { useState, useRef, useEffect } from 'react'
import { Button, Input, Select, Spin, message } from '@douyinfe/semi-ui'
import axios from 'axios'

const ChatInterface = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: '你好！我是你的AI助手，有什么我可以帮助你的吗？'
    }
  ])
  const [inputValue, setInputValue] = useState('')
  const [selectedModel, setSelectedModel] = useState('gpt-3.5-turbo')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef(null)

  const models = [
    { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
    { value: 'gpt-4', label: 'GPT-4' },
    { value: 'claude-3-sonnet-20240229', label: 'Claude 3 Sonnet' },
    { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro' }
  ]

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async () => {
    if (!inputValue.trim()) return

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: inputValue
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      const response = await axios.post('/api/chat/completions', {
        model: selectedModel,
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          ...messages.map(msg => ({ role: msg.role, content: msg.content })),
          { role: 'user', content: inputValue }
        ],
        stream: true
      })

      let assistantMessage = ''
      const assistantId = Date.now() + 1

      // 处理流式响应
      const reader = response.data.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') break
            try {
              const json = JSON.parse(data)
              if (json.choices && json.choices[0].delta?.content) {
                assistantMessage += json.choices[0].delta.content
                setMessages(prev => {
                  const existingAssistantMessage = prev.find(msg => msg.id === assistantId)
                  if (existingAssistantMessage) {
                    return prev.map(msg =>
                      msg.id === assistantId
                        ? { ...msg, content: assistantMessage }
                        : msg
                    )
                  } else {
                    return [...prev, {
                      id: assistantId,
                      role: 'assistant',
                      content: assistantMessage
                    }]
                  }
                })
              }
            } catch (e) {
              console.error('Error parsing SSE message:', e)
            }
          }
        }
      }
    } catch (error) {
      console.error('Error sending message:', error)
      message.error('发送消息失败，请稍后重试')
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        content: '抱歉，我暂时无法响应你的请求，请稍后重试。'
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100vh',
      backgroundColor: '#f5f5f5'
    }}>
      {/* 头部 */}
      <div style={{ 
        backgroundColor: '#fff', 
        padding: '16px', 
        borderBottom: '1px solid #e8e8e8',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h1 style={{ margin: 0, fontSize: '18px' }}>AI 聊天助手</h1>
        <Select
          value={selectedModel}
          onChange={setSelectedModel}
          options={models}
          style={{ width: '200px' }}
        />
      </div>

      {/* 消息列表 */}
      <div style={{ 
        flex: 1, 
        overflowY: 'auto',
        padding: '16px'
      }}>
        {messages.map(message => (
          <div 
            key={message.id}
            style={{
              marginBottom: '16px',
              display: 'flex',
              justifyContent: message.role === 'user' ? 'flex-end' : 'flex-start'
            }}
          >
            <div
              style={{
                maxWidth: '70%',
                padding: '12px 16px',
                borderRadius: '18px',
                backgroundColor: message.role === 'user' ? '#1890ff' : '#fff',
                color: message.role === 'user' ? '#fff' : '#333',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
              }}
            >
              {message.content}
            </div>
          </div>
        ))}
        {isLoading && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'flex-start',
            marginBottom: '16px'
          }}>
            <div
              style={{
                maxWidth: '70%',
                padding: '12px 16px',
                borderRadius: '18px',
                backgroundColor: '#fff',
                color: '#333',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <Spin size="small" />
              <span style={{ marginLeft: '8px' }}>正在思考...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入区域 */}
      <div style={{ 
        backgroundColor: '#fff', 
        padding: '16px', 
        borderTop: '1px solid #e8e8e8'
      }}>
        <Input.TextArea
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="输入你的问题..."
          style={{ minHeight: '80px', marginBottom: '8px' }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button 
            type="primary" 
            onClick={handleSend}
            loading={isLoading}
            disabled={isLoading}
          >
            发送
          </Button>
        </div>
      </div>
    </div>
  )
}

export default ChatInterface