import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import ChatInterface from './components/ChatInterface'

function App() {
  return (
    <Router>
      <div className="App" style={{ width: '100vw', height: '100vh' }}>
        <Routes>
          <Route path="/" element={<ChatInterface />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App