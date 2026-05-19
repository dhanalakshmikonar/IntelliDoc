import { useState, useRef, useCallback } from 'react'
import './UploadPanel.css'

export default function UploadPanel({ documents, activeDoc, onUploaded, onSelect, onDelete }) {
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const [progress, setProgress] = useState(0)
  const fileRef = useRef()

  const handleFile = useCallback(async (file) => {
    if (!file) return
    if (!file.name.endsWith('.pdf')) {
      setError('Please upload a PDF file.')
      return
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('File too large. Max 20MB.')
      return
    }

    setError(null)
    setUploading(true)
    setProgress(0)

    // Fake progress animation
    const progressInterval = setInterval(() => {
      setProgress(p => Math.min(p + Math.random() * 15, 85))
    }, 200)

    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Upload failed')
      setProgress(100)
      setTimeout(() => {
        onUploaded(data)
        setUploading(false)
        setProgress(0)
      }, 400)
    } catch (e) {
      setError(e.message)
      setUploading(false)
      setProgress(0)
    } finally {
      clearInterval(progressInterval)
    }
  }, [onUploaded])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const onDragOver = useCallback((e) => { e.preventDefault(); setDragging(true) }, [])
  const onDragLeave = useCallback(() => setDragging(false), [])

  return (
    <div className="upload-panel">
      <div className="panel-section-title">Documents</div>

      <div
        className={`drop-zone ${dragging ? 'dragging' : ''} ${uploading ? 'uploading' : ''}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !uploading && fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".pdf"
          style={{ display: 'none' }}
          onChange={e => handleFile(e.target.files[0])}
        />
        {uploading ? (
          <div className="upload-progress-view">
            <div className="upload-spinner" />
            <span className="upload-status-text">Processing PDF…</span>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : (
          <div className="drop-content">
            <div className="drop-icon">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <path d="M16 22V10M16 10L11 15M16 10L21 15" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <rect x="4" y="24" width="24" height="4" rx="2" fill="rgba(108,99,255,0.15)" stroke="rgba(108,99,255,0.3)" strokeWidth="1"/>
              </svg>
            </div>
            <span className="drop-label">Drop PDF or click to upload</span>
            <span className="drop-sub">Max 20MB</span>
          </div>
        )}
      </div>

      {error && (
        <div className="upload-error animate-fadeIn">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="6" stroke="var(--accent-2)" strokeWidth="1.5"/>
            <path d="M7 4v3M7 9.5v.5" stroke="var(--accent-2)" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          {error}
        </div>
      )}

      {documents.length > 0 && (
        <div className="doc-list">
          {documents.map((doc, i) => (
            <DocItem
              key={doc.doc_id}
              doc={doc}
              active={activeDoc?.doc_id === doc.doc_id}
              onSelect={() => onSelect(doc)}
              onDelete={() => onDelete(doc.doc_id)}
              style={{ animationDelay: `${i * 0.05}s` }}
            />
          ))}
        </div>
      )}

      {documents.length === 0 && !uploading && (
        <div className="no-docs">
          <span>No documents yet</span>
        </div>
      )}
    </div>
  )
}

function DocItem({ doc, active, onSelect, onDelete, style }) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <div
      className={`doc-item animate-fadeUp ${active ? 'active' : ''}`}
      style={style}
      onClick={onSelect}
    >
      <div className="doc-icon">
        <svg width="18" height="22" viewBox="0 0 18 22" fill="none">
          <rect x="1" y="1" width="16" height="20" rx="3" fill={active ? 'rgba(108,99,255,0.2)' : 'rgba(255,255,255,0.04)'} stroke={active ? 'var(--accent)' : 'var(--border)'} strokeWidth="1.5"/>
          <rect x="4" y="6" width="10" height="1.5" rx="0.75" fill={active ? 'var(--accent)' : 'var(--text-3)'}/>
          <rect x="4" y="10" width="7" height="1.5" rx="0.75" fill={active ? 'rgba(108,99,255,0.6)' : 'var(--text-3)'} fillOpacity="0.6"/>
          <rect x="4" y="14" width="8" height="1.5" rx="0.75" fill={active ? 'rgba(108,99,255,0.4)' : 'var(--text-3)'} fillOpacity="0.4"/>
        </svg>
      </div>
      <div className="doc-info">
        <div className="doc-name" title={doc.filename}>{doc.filename}</div>
        <div className="doc-meta">{doc.total_pages} pages · {(doc.word_count || 0).toLocaleString()} words</div>
      </div>
      <button
        className={`doc-delete ${confirmDelete ? 'confirm' : ''}`}
        onClick={(e) => {
          e.stopPropagation()
          if (confirmDelete) onDelete()
          else { setConfirmDelete(true); setTimeout(() => setConfirmDelete(false), 2000) }
        }}
        title={confirmDelete ? 'Click again to confirm' : 'Remove document'}
      >
        {confirmDelete ? '✓' : '×'}
      </button>
    </div>
  )
}
