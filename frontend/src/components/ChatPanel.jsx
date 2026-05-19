import { useState, useRef, useEffect, useCallback } from 'react'
import './ChatPanel.css'

const SUGGESTIONS = [
  "What is the main topic of this document?",
  "Summarize the key points",
  "What conclusions does the document reach?",
  "Who are the key people or organizations mentioned?",
]

export default function ChatPanel({ doc, history, onHistoryUpdate }) {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history, loading])

  useEffect(() => {
    inputRef.current?.focus()
  }, [doc.doc_id])

  const sendMessage = useCallback(async (question) => {
    const q = question || input.trim()
    if (!q || loading) return

    setInput('')
    setError(null)

    const userMsg = { role: 'user', content: q, id: Date.now() }
    const newHistory = [...history, userMsg]
    onHistoryUpdate(newHistory)
    setLoading(true)

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doc_id: doc.doc_id,
          question: q,
          chat_history: history.slice(-10).map(m => ({ role: m.role, content: m.content }))
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed to get answer')

      const assistantMsg = {
        role: 'assistant',
        content: data.answer,
        page_references: data.page_references,
        not_available: data.not_available,
        id: Date.now() + 1
      }
      onHistoryUpdate([...newHistory, assistantMsg])
    } catch (e) {
      setError(e.message)
      onHistoryUpdate(history)
    } finally {
      setLoading(false)
    }
  }, [input, loading, history, doc.doc_id, onHistoryUpdate])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const clearHistory = () => {
    if (window.confirm('Clear chat history for this document?')) {
      onHistoryUpdate([])
    }
  }

  return (
    <div className="chat-panel">
      {/* Doc header */}
      <div className="chat-doc-header">
        <div className="chat-doc-icon">
          <svg width="16" height="20" viewBox="0 0 16 20" fill="none">
            <rect x="1" y="1" width="14" height="18" rx="2.5" fill="rgba(108,99,255,0.15)" stroke="var(--accent)" strokeWidth="1.5"/>
            <rect x="4" y="6" width="8" height="1.5" rx="0.75" fill="var(--accent)"/>
            <rect x="4" y="10" width="5" height="1.5" rx="0.75" fill="rgba(108,99,255,0.5)"/>
            <rect x="4" y="14" width="6" height="1.5" rx="0.75" fill="rgba(108,99,255,0.35)"/>
          </svg>
        </div>
        <div className="chat-doc-info">
          <div className="chat-doc-name">{doc.filename}</div>
          <div className="chat-doc-stats">{doc.total_pages} pages · {(doc.word_count || 0).toLocaleString()} words</div>
        </div>
        {history.length > 0 && (
          <button className="clear-btn" onClick={clearHistory} title="Clear chat">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 3.5h10M5.5 3.5V2.5h3v1M6 6v4M8 6v4M3 3.5l.5 8h7l.5-8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="messages-area">
        {history.length === 0 && (
          <div className="chat-welcome animate-fadeUp">
            <div className="welcome-emoji">🔍</div>
            <h3 className="welcome-title">Ask anything about this document</h3>
            <p className="welcome-sub">Answers are strictly based on the document content — no hallucinations.</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  className="suggestion-btn"
                  onClick={() => sendMessage(s)}
                  style={{ animationDelay: `${i * 0.08}s` }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {history.map((msg, i) => (
          <Message key={msg.id || i} msg={msg} index={i} />
        ))}

        {loading && <TypingIndicator />}
        {error && (
          <div className="chat-error animate-fadeIn">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="6" stroke="var(--accent-2)" strokeWidth="1.5"/>
              <path d="M7 4v3M7 10v.5" stroke="var(--accent-2)" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            {error}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="chat-input-area">
        <div className="input-wrapper">
          <textarea
            ref={inputRef}
            className="chat-input"
            placeholder="Ask a question about this document…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={loading}
          />
          <button
            className={`send-btn ${input.trim() && !loading ? 'active' : ''}`}
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            title="Send (Enter)"
          >
            {loading ? (
              <div className="send-spinner" />
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M14 8L2 2l3 6-3 6 12-6z" fill="currentColor"/>
              </svg>
            )}
          </button>
        </div>
        <div className="input-hint">Enter to send · Shift+Enter for new line</div>
      </div>
    </div>
  )
}

function Message({ msg, index }) {
  const isUser = msg.role === 'user'
  return (
    <div
      className={`message message-${isUser ? 'user' : 'assistant'} animate-fadeUp`}
      style={{ animationDelay: `${Math.min(index * 0.02, 0.2)}s` }}
    >
      {!isUser && (
        <div className="msg-avatar assistant-avatar">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="6" fill="rgba(108,99,255,0.3)"/>
            <circle cx="7" cy="7" r="3" fill="var(--accent)"/>
          </svg>
        </div>
      )}
      <div className={`msg-bubble ${msg.not_available ? 'not-available' : ''}`}>
        <div className="msg-content">{msg.content}</div>
        {!isUser && msg.page_references?.length > 0 && (
          <div className="page-refs">
            {msg.page_references.map((p, i) => (
              <span key={i} className="page-ref-badge">📄 Page {p}</span>
            ))}
          </div>
        )}
        {msg.not_available && (
          <div className="not-found-notice">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <circle cx="6" cy="6" r="5" stroke="rgba(255,101,132,0.6)" strokeWidth="1.2"/>
              <path d="M6 3.5v3M6 8.5v.5" stroke="rgba(255,101,132,0.6)" strokeWidth="1.2" strokeLinecap="round"/>
            </svg>
            Not found in document
          </div>
        )}
      </div>
      {isUser && (
        <div className="msg-avatar user-avatar">U</div>
      )}
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="message message-assistant animate-fadeIn">
      <div className="msg-avatar assistant-avatar">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="6" fill="rgba(108,99,255,0.3)"/>
          <circle cx="7" cy="7" r="3" fill="var(--accent)"/>
        </svg>
      </div>
      <div className="msg-bubble typing-bubble">
        <span className="typing-dot" style={{ animationDelay: '0s' }} />
        <span className="typing-dot" style={{ animationDelay: '0.2s' }} />
        <span className="typing-dot" style={{ animationDelay: '0.4s' }} />
      </div>
    </div>
  )
}
