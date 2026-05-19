import { useState, useCallback } from 'react'
import UploadPanel from './components/UploadPanel'
import ChatPanel from './components/ChatPanel'
import Header from './components/Header'
import './App.css'

export default function App() {
  const [activeDoc, setActiveDoc] = useState(null)
  const [documents, setDocuments] = useState([])
  const [chatHistories, setChatHistories] = useState({})

  const handleDocumentUploaded = useCallback((doc) => {
    setDocuments(prev => {
      const exists = prev.find(d => d.doc_id === doc.doc_id)
      if (exists) return prev
      return [...prev, doc]
    })
    setActiveDoc(doc)
    setChatHistories(prev => ({ ...prev, [doc.doc_id]: [] }))
  }, [])

  const handleSelectDoc = useCallback((doc) => {
    setActiveDoc(doc)
  }, [])

  const handleDeleteDoc = useCallback((docId) => {
    setDocuments(prev => prev.filter(d => d.doc_id !== docId))
    setChatHistories(prev => { const n = {...prev}; delete n[docId]; return n })
    setActiveDoc(prev => prev?.doc_id === docId ? null : prev)
    fetch(`/api/documents/${docId}`, { method: 'DELETE' }).catch(() => {})
  }, [])

  const handleUpdateHistory = useCallback((docId, history) => {
    setChatHistories(prev => ({ ...prev, [docId]: history }))
  }, [])

  return (
    <div className="app-shell">
      <div className="bg-grid" />
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <Header />
      <main className="app-main">
        <div className="sidebar">
          <UploadPanel
            documents={documents}
            activeDoc={activeDoc}
            onUploaded={handleDocumentUploaded}
            onSelect={handleSelectDoc}
            onDelete={handleDeleteDoc}
          />
        </div>
        <div className="chat-area">
          {activeDoc ? (
            <ChatPanel
              key={activeDoc.doc_id}
              doc={activeDoc}
              history={chatHistories[activeDoc.doc_id] || []}
              onHistoryUpdate={(h) => handleUpdateHistory(activeDoc.doc_id, h)}
            />
          ) : (
            <EmptyState />
          )}
        </div>
      </main>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="empty-state animate-fadeUp">
      <div className="empty-icon">
        <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
          <rect x="8" y="4" width="32" height="40" rx="4" fill="rgba(108,99,255,0.12)" stroke="rgba(108,99,255,0.4)" strokeWidth="1.5"/>
          <rect x="16" y="12" width="16" height="2" rx="1" fill="rgba(108,99,255,0.5)"/>
          <rect x="16" y="18" width="12" height="2" rx="1" fill="rgba(108,99,255,0.35)"/>
          <rect x="16" y="24" width="14" height="2" rx="1" fill="rgba(108,99,255,0.25)"/>
          <circle cx="40" cy="40" r="12" fill="rgba(67,232,176,0.15)" stroke="rgba(67,232,176,0.5)" strokeWidth="1.5"/>
          <path d="M36 40h8M40 36v8" stroke="rgba(67,232,176,0.8)" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </div>
      <h2 className="empty-title">No document selected</h2>
      <p className="empty-desc">Upload a PDF from the sidebar to start asking questions about its contents.</p>
      <div className="empty-hints">
        <span className="hint-pill">📄 Upload PDF</span>
        <span className="hint-pill">💬 Ask questions</span>
        <span className="hint-pill">🔍 Get precise answers</span>
      </div>
    </div>
  )
}
