import { BrowserRouter, Routes, Route, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  CreditCard,
  Calendar,
  BarChart2,
  Settings,
  Plus,
  Moon,
  Sun,
  Menu,
  X,
  Clock,
  Zap,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { ToastProvider, useToast } from './components/ui/Toast'
import { useStore } from './store/useStore'
import SubForm from './components/subscriptions/SubForm'
import Modal from './components/ui/Modal'
import { supabase } from './services/supabase'
import Auth from './components/Auth'

// Páginas
import Dashboard from './pages/Dashboard'
import Subscriptions from './pages/Subscriptions'
import CalendarPage from './pages/Calendar'
import Analytics from './pages/Analytics'
import SettingsPage from './pages/Settings'
import Timeline from './pages/Timeline'

import logoImg from './assets/logo.png'

const SIDEBAR_WIDTH = 220

const NAV = [
  { to: '/', label: 'Inicio', Icon: LayoutDashboard },
  { to: '/suscripciones', label: 'Suscripciones', Icon: CreditCard },
  { to: '/historial', label: 'Historial', Icon: Clock },
  { to: '/calendario', label: 'Calendario', Icon: Calendar },
  { to: '/analisis', label: 'Análisis', Icon: BarChart2 },
  { to: '/ajustes', label: 'Ajustes', Icon: Settings },
]

const TITLES = {
  '/': 'Inicio',
  '/suscripciones': 'Suscripciones',
  '/historial': 'Historial de Pagos',
  '/calendario': 'Calendario',
  '/analisis': 'Análisis',
  '/ajustes': 'Ajustes',
}

// Configuración de los 3 temas
const THEMES = {
  dark: { 
    icon: Moon, 
    label: 'Luna', 
    next: 'light', 
    color: '#4f98a3',
    bgGradient: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
  },
  light: { 
    icon: Sun, 
    label: 'Sol', 
    next: 'saturn', 
    color: '#01696f',
    bgGradient: 'linear-gradient(135deg, #f5f3ef 0%, #e8e6e1 100%)'
  },
  saturn: { 
    icon: Zap, 
    label: 'Saturno', 
    next: 'dark', 
    color: '#e8672a',
    bgGradient: 'linear-gradient(135deg, #1a1510 0%, #2a231c 100%)'
  }
}

function SidebarContent({ session, onNavigate }) {
  const navigate = useNavigate()
  const user = session?.user
  const metadata = user?.user_metadata || {}
  const avatarUrl = metadata.avatar_url
  const fullName = metadata.full_name
  const email = user?.email || ''
  
  const displayName = fullName || email.split('@')[0] || 'Usuario'
  const displayInitial = displayName.charAt(0).toUpperCase()

  const goToSettings = () => {
    navigate('/ajustes')
    if (onNavigate) onNavigate()
  }

  return (
    <>
      <div
        style={{
          padding: '1.25rem 1rem',
          borderBottom: '1px solid var(--color-divider)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 72,
        }}
      >
        <img
          src={logoImg}
          alt="SubTrack Logo"
          style={{ width: '100%', maxWidth: '180px', height: 'auto', objectFit: 'contain' }}
        />
      </div>

      <div style={{ flex: 1, padding: '0.75rem', overflowY: 'auto' }}>
        {NAV.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '0.625rem',
              padding: '0.75rem 0.875rem',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              fontWeight: 500,
              textDecoration: 'none',
              marginBottom: '0.25rem',
              transition: '180ms',
              color: isActive ? 'var(--color-primary)' : 'var(--color-text-muted)',
              background: isActive
                ? 'color-mix(in oklch, var(--color-primary) 10%, transparent)'
                : 'transparent',
            })}
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </div>

      <div style={{ padding: '0.75rem', borderTop: '1px solid var(--color-divider)' }}>
        <button
          onClick={goToSettings}
          style={{
            width: '100%',
            padding: '0.5rem',
            borderRadius: '0.75rem',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-divider)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'color-mix(in oklch, var(--color-primary) 10%, var(--color-surface))'
            e.currentTarget.style.borderColor = 'var(--color-primary)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'var(--color-surface)'
            e.currentTarget.style.borderColor = 'var(--color-divider)'
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '0.5rem',
              background: avatarUrl 
                ? 'transparent' 
                : 'linear-gradient(135deg, var(--color-primary) 0%, color-mix(in oklch, var(--color-primary) 50%, black) 100%)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1rem',
              fontWeight: 800,
              flexShrink: 0,
              overflow: 'hidden',
              border: '1px solid color-mix(in oklch, var(--color-text) 10%, transparent)',
            }}
          >
            {avatarUrl ? (
              <img 
                src={avatarUrl} 
                alt="Avatar" 
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => {
                  e.target.style.display = 'none'
                  e.target.parentElement.style.background = 'linear-gradient(135deg, var(--color-primary) 0%, color-mix(in oklch, var(--color-primary) 50%, black) 100%)'
                  e.target.parentElement.textContent = displayInitial
                }}
              />
            ) : (
              displayInitial
            )}
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, overflow: 'hidden', textAlign: 'left' }}>
            <span 
              style={{ 
                fontSize: '0.8rem', 
                color: 'var(--color-text)', 
                fontWeight: 700,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis' 
              }}
            >
              {displayName}
            </span>
            <span
              style={{
                fontSize: '0.68rem',
                color: 'var(--color-text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {email}
            </span>
          </div>
        </button>
      </div>
    </>
  )
}

function DesktopSidebar({ session }) {
  return (
    <aside
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: SIDEBAR_WIDTH,
        height: '100dvh',
        background: 'var(--color-surface)',
        borderRight: '1px solid var(--color-divider)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 40,
      }}
    >
      <SidebarContent session={session} />
    </aside>
  )
}

function MobileSidebar({ open, onClose, session }) {
  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.45)',
          zIndex: 79,
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'auto' : 'none',
          transition: 'opacity 0.22s ease',
        }}
      />

      <aside
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '85%',
          maxWidth: SIDEBAR_WIDTH,
          height: '100dvh',
          background: 'var(--color-surface)',
          borderRight: '1px solid var(--color-divider)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 80,
          transform: open ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.25s ease',
          boxShadow: open ? '0 20px 60px rgba(0,0,0,0.35)' : 'none',
        }}
      >
        <div
          style={{
            padding: '1rem',
            borderBottom: '1px solid var(--color-divider)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <button onClick={onClose} style={iconBtn} aria-label="Cerrar menú">
            <X size={20} />
          </button>
        </div>

        <div style={{ marginTop: -12, display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <SidebarContent session={session} onNavigate={onClose} />
        </div>
      </aside>
    </>
  )
}

function AppInner({ session }) {
  // ✅ 3 TEMAS: dark (Luna), light (Sol), saturn (Saturno)
  const [themeMode, setThemeMode] = useState(() => {
    const savedTheme = localStorage.getItem('subtrack_theme')
    if (savedTheme && ['dark', 'light', 'saturn'].includes(savedTheme)) {
      return savedTheme
    }
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    return systemDark ? 'dark' : 'light'
  })

  const [addOpen, setAddOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768)

  const location = useLocation()
  const toast = useToast()

  const store = useStore()
  const { categories, addSubscription, loadSubscriptions, setUserId } = store

  // Aplicar tema al cargar y cuando cambie
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeMode)
    localStorage.setItem('subtrack_theme', themeMode)
  }, [themeMode])

  const toggleTheme = () => {
    setThemeMode(THEMES[themeMode].next)
  }

  const CurrentThemeIcon = THEMES[themeMode].icon
  const currentThemeColor = THEMES[themeMode].color
  const currentThemeLabel = THEMES[themeMode].label

  // Guardar userId en el store cuando hay session
  useEffect(() => {
    if (session?.user?.id) {
      console.log('🔵 Usuario autenticado, guardando userId:', session.user.id)
      setUserId(session.user.id)
    }
  }, [session?.user?.id, setUserId])

  useEffect(() => {
    if (!session?.user?.id) return
    loadSubscriptions?.().catch((error) => {
      console.error(error)
      toast('❌ Error cargando tus suscripciones')
    })
  }, [session?.user?.id, loadSubscriptions, toast])

  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth <= 768
      setIsMobile(mobile)
      if (!mobile) setMobileMenuOpen(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  const handleSaveSubscription = async (data) => {
    try {
      await addSubscription(data, session.user.id)
      setAddOpen(false)
      toast('✅ Suscripción añadida')
    } catch (error) {
      console.error(error)
      toast('❌ No se pudo guardar la suscripción')
    }
  }

  return (
    <>
      {!isMobile && <DesktopSidebar session={session} />}

      {isMobile && (
        <MobileSidebar
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          session={session}
        />
      )}

      <div
        style={{
          marginLeft: isMobile ? 0 : SIDEBAR_WIDTH,
          minHeight: '100dvh',
          background: 'var(--color-bg)',
          transition: 'margin-left 0.2s ease',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header con sticky */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 100,
            background: 'var(--color-bg)',
            borderBottom: '1px solid var(--color-divider)',
            width: '100%',
          }}
        >
          <div
            style={{
              minHeight: 56,
              padding: isMobile ? '0 1rem' : '0 1.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              width: '100%',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
              {isMobile && (
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  style={iconBtn}
                  aria-label="Abrir menú"
                >
                  <Menu size={20} />
                </button>
              )}

              <span
                style={{
                  fontWeight: 700,
                  color: 'var(--color-text)',
                  fontSize: '0.9375rem',
                  whiteSpace: 'nowrap',
                }}
              >
                {TITLES[location.pathname] || 'SubTrack'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
              {/* Botón de tema con 3 modos */}
              <button 
                onClick={toggleTheme} 
                style={{
                  ...iconBtn,
                  background: `color-mix(in oklch, ${currentThemeColor} 15%, var(--color-surface))`,
                  border: `1px solid color-mix(in oklch, ${currentThemeColor} 30%, transparent)`,
                }} 
                aria-label={`Tema ${currentThemeLabel}`}
                title={`Tema actual: ${currentThemeLabel} (toca para cambiar a ${THEMES[themeMode].next === 'dark' ? 'Luna' : THEMES[themeMode].next === 'light' ? 'Sol' : 'Saturno'})`}
              >
                <CurrentThemeIcon size={16} style={{ color: currentThemeColor }} />
              </button>

              <button
                onClick={() => setAddOpen(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: isMobile ? 0 : '0.375rem',
                  padding: isMobile ? '0.5rem' : '0.4375rem 0.875rem',
                  borderRadius: '0.5rem',
                  background: 'var(--color-primary)',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  transition: 'background 0.2s ease',
                  width: isMobile ? 38 : 'auto',
                  height: 38,
                }}
              >
                <Plus size={15} />
                {!isMobile && <span>Nueva</span>}
              </button>
            </div>
          </div>
        </div>

        <main style={{ 
          flex: 1,
          minWidth: 0, 
          width: '100%', 
          maxWidth: '100%', 
          overflowX: 'hidden',
        }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/suscripciones" element={<Subscriptions />} />
            <Route path="/historial" element={<Timeline />} />
            <Route path="/calendario" element={<CalendarPage />} />
            <Route path="/analisis" element={<Analytics />} />
            <Route path="/ajustes" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Nueva suscripción">
        <SubForm
          categories={categories}
          onSave={handleSaveSubscription}
          onCancel={() => setAddOpen(false)}
        />
      </Modal>
    </>
  )
}

export default function App() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return
      if (error) console.error(error)
      setSession(data?.session ?? null)
      setAuthLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setAuthLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  if (authLoading) {
    return (
      <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: 'var(--color-bg)', color: 'var(--color-text)' }}>
        Cargando...
      </div>
    )
  }

  if (!session) return <Auth />

  return (
    <BrowserRouter>
      <ToastProvider>
        <AppInner session={session} />
      </ToastProvider>
    </BrowserRouter>
  )
}

const iconBtn = {
  background: 'transparent',
  border: '1px solid transparent',
  color: 'var(--color-text-muted)',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '0.5rem',
  borderRadius: '0.5rem',
  transition: 'all 0.2s ease',
}