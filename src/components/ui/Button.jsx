export default function Button({ children, variant = 'primary', onClick, type = 'button', disabled, style: extra = {} }) {
  const base = {
    display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
    padding: '0.46875rem 1rem', borderRadius: '0.5rem',
    fontSize: '0.875rem', fontWeight: 600,
    cursor: disabled ? 'not-allowed' : 'pointer',
    border: 'none', transition: '180ms',
    opacity: disabled ? 0.5 : 1, fontFamily: 'inherit',
  }
  const variants = {
    primary: { background: 'var(--color-primary)', color: '#fff' },
    ghost:   { background: 'transparent', color: 'var(--color-text-muted)', border: '1px solid var(--color-border)' },
    danger:  { background: 'transparent', color: 'var(--color-error)', border: '1px solid color-mix(in oklch, var(--color-error) 30%, transparent)' },
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={{ ...base, ...variants[variant], ...extra }}>
      {children}
    </button>
  )
}