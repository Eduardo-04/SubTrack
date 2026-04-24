import { createContext, useContext, useState, useCallback } from 'react'

const ToastCtx = createContext(null)
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const toast = useCallback((msg) => {
    const id = Date.now()
    setToasts(t => [...t, { id, msg }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000)
  }, [])

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div style={{
        position: 'fixed', bottom: '1.5rem', right: '1.5rem',
        zIndex: 100, display: 'flex', flexDirection: 'column',
        gap: '0.5rem', pointerEvents: 'none',
      }}>
        {toasts.map(t => (
          <div key={t.id} style={{
            background: 'var(--color-surface-offset, #2d2c2a)',
            border: '1px solid var(--color-border)',
            borderRadius: '0.75rem', padding: '0.75rem 1rem',
            fontSize: '0.875rem', color: 'var(--color-text)',
            boxShadow: '0 4px 12px oklch(0 0 0 / 0.3)',
            animation: 'toastIn 0.2s ease',
          }}>
            {t.msg}
          </div>
        ))}
      </div>
      <style>{`@keyframes toastIn { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }`}</style>
    </ToastCtx.Provider>
  )
}