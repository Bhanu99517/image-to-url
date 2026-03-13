import { useState, useRef, useCallback } from 'react'

const API_KEY = import.meta.env.VITE_IMGBB_API_KEY

function App() {
  const [state, setState] = useState('idle') // idle | uploading | done | error
  const [file, setFile] = useState(null)
  const [previewSrc, setPreviewSrc] = useState('')
  const [result, setResult] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [toast, setToast] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef()

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const upload = useCallback(async (f) => {
    if (!f || !f.type.startsWith('image/')) {
      showToast('⚠ Please select an image file')
      return
    }

    setFile(f)
    setPreviewSrc(URL.createObjectURL(f))
    setState('uploading')
    setResult(null)

    try {
      const formData = new FormData()
      formData.append('image', f)
      formData.append('key', API_KEY)

      const res = await fetch('https://api.imgbb.com/1/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (data.success) {
        setResult(data.data)
        setState('done')
      } else {
        throw new Error(data.error?.message || 'Upload failed')
      }
    } catch (err) {
      setErrorMsg(err.message)
      setState('error')
    }
  }, [])

  const handleFileInput = (e) => {
    if (e.target.files[0]) upload(e.target.files[0])
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    upload(e.dataTransfer.files[0])
  }

  const copyURL = async (url) => {
    try {
      await navigator.clipboard.writeText(url)
      showToast('✓ Copied to clipboard!')
    } catch {
      showToast('⚠ Press Ctrl+C to copy')
    }
  }

  const reset = () => {
    setState('idle')
    setFile(null)
    setPreviewSrc('')
    setResult(null)
    setErrorMsg('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <h1 style={styles.h1}>🔗 Image → HTTPS URL</h1>
        <p style={styles.subtitle}>// upload image · get a real public https:// link</p>
      </header>

      <div style={styles.card}>

        {/* IDLE */}
        {state === 'idle' && (
          <div
            style={{ ...styles.dropZone, ...(dragging ? styles.dropZoneActive : {}) }}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <span style={styles.dropIcon}>📂</span>
            <span style={styles.dropLabel}>Select or drop an image</span>
            <button style={styles.pickBtn} onClick={() => fileInputRef.current.click()}>
              Choose Image
            </button>
            <span style={styles.dropHint}>PNG · JPG · GIF · WEBP · BMP — max 32MB</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileInput}
            />
          </div>
        )}

        {/* UPLOADING */}
        {state === 'uploading' && (
          <div style={styles.uploadingBox}>
            <div style={styles.spinnerWrap}>
              <div style={styles.spinner} />
            </div>
            <div style={styles.uploadingText}>Uploading to imgbb...</div>
            <div style={styles.uploadingSub}>Getting your https:// link</div>
          </div>
        )}

        {/* ERROR */}
        {state === 'error' && (
          <div style={styles.errorBox}>
            <div style={styles.errorTitle}>❌ Upload failed</div>
            <div style={styles.errorMsg}>{errorMsg}</div>
            <button style={styles.retryBtn} onClick={reset}>Try again</button>
          </div>
        )}

        {/* DONE */}
        {state === 'done' && result && (
          <div>
            <div style={styles.successBadge}>✅ Image uploaded successfully!</div>

            <div style={styles.previewRow}>
              <img src={previewSrc} alt="preview" style={styles.previewImg} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={styles.fileName}>{file?.name}</div>
                <div style={styles.fileMeta}>
                  {file?.type} · {formatBytes(file?.size)}
                </div>
              </div>
            </div>

            <div style={styles.label}>▸ Your HTTPS Image URL</div>
            <div style={styles.urlBox}>{result.url}</div>

            <div style={styles.actions}>
              <button style={styles.btnGreen} onClick={() => copyURL(result.url)}>
                📋 Copy URL
              </button>
              <button style={styles.btnGhost} onClick={() => window.open(result.url, '_blank')}>
                ↗ Open Image
              </button>
            </div>

            <div style={styles.extraLinks}>
              {result.thumb?.url && (
                <LinkChip label="Thumbnail" url={result.thumb.url} />
              )}
              {result.url_viewer && (
                <LinkChip label="View Page" url={result.url_viewer} />
              )}
              {result.delete_url && (
                <LinkChip label="Delete Link" url={result.delete_url} />
              )}
            </div>

            <button style={styles.resetBtn} onClick={reset}>
              ✕ Convert another image
            </button>
          </div>
        )}
      </div>

      <footer style={styles.footer}>
        Powered by imgbb · Images are publicly accessible via the URL
      </footer>

      {/* Toast */}
      {toast && (
        <div style={styles.toast}>{toast}</div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}

function LinkChip({ label, url }) {
  return (
    <div style={styles.linkChip}>
      <b style={styles.linkChipLabel}>{label}</b>
      <a href={url} target="_blank" rel="noreferrer" style={styles.linkChipUrl}>
        {url}
      </a>
    </div>
  )
}

function formatBytes(b) {
  if (!b) return ''
  if (b < 1024) return b + ' B'
  if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'
  return (b / 1048576).toFixed(2) + ' MB'
}

const styles = {
  page: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    minHeight: '100vh', padding: '0 16px 60px',
  },
  header: { textAlign: 'center', padding: '50px 20px 10px' },
  h1: {
    fontSize: 'clamp(2rem, 6vw, 3.5rem)', fontWeight: 800,
    letterSpacing: '-0.03em', color: '#7fff6e',
  },
  subtitle: { marginTop: 8, color: '#555570', fontSize: '0.88rem', fontFamily: 'monospace' },

  card: {
    width: '100%', maxWidth: 640, marginTop: 36,
    background: '#13131e', border: '1px solid #1e1e2e',
    borderRadius: 18, padding: 30,
    boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
  },

  dropZone: {
    border: '2px dashed #2a2a3e', borderRadius: 12,
    padding: '48px 24px', textAlign: 'center',
    background: 'rgba(255,255,255,0.01)',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
    transition: 'border-color 0.2s',
  },
  dropZoneActive: { borderColor: '#7fff6e', background: 'rgba(127,255,110,0.04)' },
  dropIcon: { fontSize: '2.8rem' },
  dropLabel: { fontSize: '1rem', fontWeight: 700, color: '#ccc' },
  pickBtn: {
    padding: '11px 28px', background: '#7fff6e', color: '#0a0a0f',
    fontWeight: 700, fontSize: '0.9rem', borderRadius: 9,
    cursor: 'pointer', border: 'none', fontFamily: 'inherit',
  },
  dropHint: { fontSize: '0.75rem', color: '#444460', fontFamily: 'monospace' },

  uploadingBox: { textAlign: 'center', padding: '40px 0' },
  spinnerWrap: { display: 'flex', justifyContent: 'center', marginBottom: 16 },
  spinner: {
    width: 44, height: 44,
    border: '3px solid #1e1e2e', borderTopColor: '#7fff6e',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  uploadingText: { color: '#7fff6e', fontWeight: 700, fontSize: '0.95rem' },
  uploadingSub: { color: '#555570', fontSize: '0.75rem', fontFamily: 'monospace', marginTop: 6 },

  errorBox: {
    textAlign: 'center', padding: '32px 0',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
  },
  errorTitle: { fontSize: '1.1rem', fontWeight: 700, color: '#ff5f6e' },
  errorMsg: { fontSize: '0.8rem', fontFamily: 'monospace', color: '#555570' },
  retryBtn: {
    padding: '10px 24px', background: '#ff5f6e', color: '#fff',
    fontWeight: 700, borderRadius: 9, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
  },

  successBadge: {
    display: 'flex', alignItems: 'center', gap: 10,
    background: 'rgba(127,255,110,0.08)', border: '1px solid rgba(127,255,110,0.2)',
    borderRadius: 10, padding: '12px 16px', marginBottom: 20,
    fontSize: '0.85rem', fontWeight: 700, color: '#7fff6e',
  },

  previewRow: { display: 'flex', gap: 14, alignItems: 'center', marginBottom: 20 },
  previewImg: { width: 72, height: 72, objectFit: 'cover', borderRadius: 8, border: '1px solid #2a2a3e', flexShrink: 0 },
  fileName: { fontWeight: 700, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  fileMeta: { fontSize: '0.72rem', fontFamily: 'monospace', color: '#555570', marginTop: 3 },

  label: {
    fontSize: '0.68rem', fontFamily: 'monospace',
    letterSpacing: '0.12em', textTransform: 'uppercase',
    color: '#555570', marginBottom: 8,
  },
  urlBox: {
    background: '#08080f', border: '1px solid #1e1e2e',
    borderRadius: 10, padding: '12px 14px',
    fontFamily: 'monospace', fontSize: '0.75rem', color: '#4fffdf',
    wordBreak: 'break-all', lineHeight: 1.6, userSelect: 'all',
  },

  actions: { display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' },
  btnGreen: {
    flex: 1, minWidth: 110, padding: 12, borderRadius: 9,
    background: '#7fff6e', color: '#0a0a0f',
    border: 'none', fontFamily: 'inherit', fontWeight: 700,
    fontSize: '0.85rem', cursor: 'pointer',
  },
  btnGhost: {
    flex: 1, minWidth: 110, padding: 12, borderRadius: 9,
    background: 'transparent', color: '#ccc',
    border: '1px solid #2a2a3e', fontFamily: 'inherit', fontWeight: 700,
    fontSize: '0.85rem', cursor: 'pointer',
  },

  extraLinks: { display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 },
  linkChip: {
    flex: 1, minWidth: 130,
    background: '#08080f', border: '1px solid #1e1e2e',
    borderRadius: 9, padding: '10px 14px',
    fontFamily: 'monospace', fontSize: '0.7rem', color: '#555570',
  },
  linkChipLabel: {
    display: 'block', color: '#aaa', marginBottom: 4,
    fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.1em',
  },
  linkChipUrl: { color: '#4fffdf', textDecoration: 'none', wordBreak: 'break-all' },

  resetBtn: {
    display: 'block', width: '100%', marginTop: 16, padding: 10,
    background: 'transparent', border: '1px solid rgba(255,95,110,0.3)',
    color: '#ff5f6e', borderRadius: 9,
    fontFamily: 'inherit', fontWeight: 600, fontSize: '0.83rem', cursor: 'pointer',
  },

  footer: {
    marginTop: 28, fontFamily: 'monospace',
    fontSize: '0.68rem', color: '#2a2a40', textAlign: 'center',
  },

  toast: {
    position: 'fixed', bottom: 28, left: '50%',
    transform: 'translateX(-50%)',
    background: '#7fff6e', color: '#0a0a0f',
    fontFamily: 'monospace', fontWeight: 700, fontSize: '0.8rem',
    padding: '10px 22px', borderRadius: 100,
    zIndex: 999, pointerEvents: 'none',
    animation: 'none',
  },
}

export default App
