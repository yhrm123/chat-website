import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import ChatInterface from './ChatInterface'

// 模拟axios
jest.mock('axios', () => ({
  post: jest.fn(() => Promise.resolve({
    data: {
      id: 'chatcmpl-123',
      object: 'chat.completion',
      created: 1677858242,
      model: 'gpt-3.5-turbo',
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: '你好！我是你的AI助手，很高兴为你服务。'
        },
        finish_reason: 'stop'
      }],
      usage: {
        prompt_tokens: 10,
        completion_tokens: 20,
        total_tokens: 30
      }
    }
  }))
}))

describe('ChatInterface', () => {
  test('renders chat interface', () => {
    render(<ChatInterface />)
    expect(screen.getByText('AI 聊天助手')).toBeInTheDocument()
    expect(screen.getByText('你好！我是你的AI助手，有什么我可以帮助你的吗？')).toBeInTheDocument()
  })

  test('sends message when send button is clicked', async () => {
    render(<ChatInterface />)
    
    const input = screen.getByPlaceholderText('输入你的问题...')
    const sendButton = screen.getByText('发送')
    
    fireEvent.change(input, { target: { value: '你好' } })
    fireEvent.click(sendButton)
    
    await waitFor(() => {
      expect(screen.getByText('你好')).toBeInTheDocument()
    })
  })

  test('changes model when model selector is used', () => {
    render(<ChatInterface />)
    
    const modelSelector = screen.getByDisplayValue('GPT-3.5 Turbo')
    fireEvent.mouseDown(modelSelector)
    
    // 这里需要根据实际的选择器实现进行调整
  })
})
