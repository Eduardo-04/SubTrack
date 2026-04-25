import { useState } from 'react'
import { supabase } from '../services/supabase'
import { Mail, Lock, Loader2, ArrowRight } from 'lucide-react'

export default function Auth() {
  const [mode, setMode] = useState('login') // 'login', 'signup', 'forgot'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        })
        if (error) throw error
        setMessage({ type: 'success', text: '¡Cuenta creada! Revisa tu correo para confirmar.' })
      } else if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (error) throw error
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email)
        if (error) throw error
        setMessage({ type: 'success', text: 'Te enviamos un enlace para recuperar tu contraseña.' })
      }
    } catch (err) {
      let errorMsg = err.message
      if (errorMsg.includes('Invalid login')) errorMsg = 'Correo o contraseña incorrectos.'
      if (errorMsg.includes('User already registered')) errorMsg = 'Este correo ya está registrado.'
      
      setMessage({ type: 'error', text: errorMsg })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        
        {/* Header y Logo centrado forzado */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <img 
            src="/logo1.png" 
            alt="SubTrack Logo" 
            style={{ 
              display: 'block', 
              margin: '0 auto 1.5rem auto', 
              width: 140, 
              height: 'auto', 
              objectFit: 'contain' 
            }} 
          />
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--color-text)', margin: '0 0 0.5rem 0' }}>
            {mode === 'login' && 'Bienvenido de vuelta a SubTrack'}
            {mode === 'signup' && 'Crea tu cuenta'}
            {mode === 'forgot' && 'Recupera tu acceso'}
          </h1>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', margin: 0 }}>
            {mode === 'login' && 'Inicia sesión para ver tus suscripciones'}
            {mode === 'signup' && 'Comienza a gestionar tus gastos hoy'}
            {mode === 'forgot' && 'Ingresa tu correo y te ayudaremos'}
          </p>
        </div>

        {/* Alertas */}
        {message.text && (
          <div style={message.type === 'error' ? alertErrorStyle : alertSuccessStyle}>
            {message.text}
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div style={inputGroup}>
            <Mail size={18} style={inputIcon} />
            <input
              type="email"
              placeholder="correo@ejemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={inputStyle}
            />
          </div>

          {mode !== 'forgot' && (
            <div style={inputGroup}>
              <Lock size={18} style={inputIcon} />
              <input
                type="password"
                placeholder="Tu contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={inputStyle}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={buttonStyle}
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <>
                {mode === 'login' && 'Entrar'}
                {mode === 'signup' && 'Crear cuenta'}
                {mode === 'forgot' && 'Enviar enlace'}
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {/* Navegación entre vistas */}
        <div style={footerStyle}>
          {mode === 'login' ? (
            <>
              <button type="button" onClick={() => setMode('forgot')} style={linkStyle}>
                ¿Olvidaste tu contraseña?
              </button>
              <span style={{ color: 'var(--color-text-muted)' }}>
                ¿No tienes cuenta?{' '}
                <button type="button" onClick={() => setMode('signup')} style={linkStyleBold}>
                  Regístrate
                </button>
              </span>
            </>
          ) : (
            <span style={{ color: 'var(--color-text-muted)' }}>
              ¿Ya tienes cuenta?{' '}
              <button type="button" onClick={() => setMode('login')} style={linkStyleBold}>
                Inicia sesión
              </button>
            </span>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

const containerStyle = {
  minHeight: '100dvh',
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'var(--color-bg)',
  padding: '1.5rem',
  boxSizing: 'border-box', // Evita que el padding desborde el ancho
}

const cardStyle = {
  width: '100%',
  maxWidth: 420,
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: '1.25rem',
  padding: '2.5rem 2rem',
  boxShadow: '0 20px 40px -15px rgba(0,0,0,0.2)',
  boxSizing: 'border-box', // Asegura que el padding interno no lo haga más grande
}

const inputGroup = {
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
}

const inputIcon = {
  position: 'absolute',
  left: '1.1rem',
  color: 'var(--color-text-muted)',
  pointerEvents: 'none',
}

const inputStyle = {
  width: '100%',
  padding: '0.875rem 1rem 0.875rem 2.8rem',
  background: 'var(--color-surface-2, #201f1d)',
  border: '1px solid var(--color-border)',
  borderRadius: '0.75rem',
  color: 'var(--color-text)',
  fontSize: '0.95rem',
  outline: 'none',
  fontFamily: 'inherit',
  boxSizing: 'border-box',
  transition: 'border-color 0.2s ease',
}

const buttonStyle = {
  width: '100%',
  background: 'var(--color-primary)',
  color: 'white',
  border: 'none',
  borderRadius: '0.75rem',
  padding: '0.875rem',
  fontWeight: 700,
  fontSize: '1rem',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '0.5rem',
  transition: 'opacity 0.2s ease',
  marginTop: '0.5rem',
  boxSizing: 'border-box',
}

const footerStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '1rem',
  marginTop: '2rem',
  fontSize: '0.9rem',
}

const linkStyle = {
  background: 'none',
  border: 'none',
  color: 'var(--color-primary)',
  cursor: 'pointer',
  padding: 0,
  fontSize: 'inherit',
}

const linkStyleBold = {
  ...linkStyle,
  fontWeight: 700,
}

const alertErrorStyle = {
  background: 'color-mix(in oklch, var(--color-error, #ef4444) 15%, transparent)',
  color: 'var(--color-error, #ef4444)',
  padding: '0.875rem',
  borderRadius: '0.75rem',
  fontSize: '0.875rem',
  fontWeight: 500,
  marginBottom: '1.5rem',
  textAlign: 'center',
  border: '1px solid color-mix(in oklch, var(--color-error, #ef4444) 30%, transparent)',
  boxSizing: 'border-box',
}

const alertSuccessStyle = {
  background: 'color-mix(in oklch, var(--color-success, #22c55e) 15%, transparent)',
  color: 'var(--color-success, #22c55e)',
  padding: '0.875rem',
  borderRadius: '0.75rem',
  fontSize: '0.875rem',
  fontWeight: 500,
  marginBottom: '1.5rem',
  textAlign: 'center',
  border: '1px solid color-mix(in oklch, var(--color-success, #22c55e) 30%, transparent)',
  boxSizing: 'border-box',
}