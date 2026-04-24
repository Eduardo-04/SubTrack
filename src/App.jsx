import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, CreditCard, Calendar, BarChart2, Settings, Plus, Moon, Sun, LogOut } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ToastProvider, useToast } from './components/ui/Toast'
import { useStore } from './store/useStore'
import SubForm from './components/subscriptions/SubForm'
import Modal from './components/ui/Modal'
import { supabase } from './services/supabase'
import Auth from './components/Auth'

import Dashboard from './pages/Dashboard'
import Subscriptions from './pages/Subscriptions'
import CalendarPage from './pages/Calendar'
import Analytics from './pages/Analytics'
import SettingsPage from './pages/Settings'

import logoImg from './assets/logo.png'

const NAV = [
  { to: '/', label: 'Inicio', Icon: LayoutDashboard },
  { to: '/suscripciones', label: 'Suscripciones', Icon: CreditCard },
  { to: '/calendario', label: 'Calendario', Icon: Calendar },
  { to: '/analisis', label: 'Análisis', Icon: BarChart2 },
  { to: '/ajustes', label: 'Ajustes', Icon: Settings },
]

const TITLES = {
  '/': 'Inicio',
  '/suscripciones': 'Suscripciones',
  '/calendario': 'Calendario',
  '/analisis': 'Análisis',
  '/ajustes': 'Ajustes',
}

function Sidebar() {
  return (
    <nav
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        height: '100dvh',
        width: 220,
        background: 'var(--color-surface)',
        borderRight: '1px solid var(--color-divider)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 40,
      }}
    >
      <div
        style={{
          padding: '1.5rem 1rem',
          borderBottom: '1px solid var(--color-divider)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <img 
          src={logoImg} 
          alt="SubTrack Logo" 
          style={{ width: 500, height: 110, objectFit: 'contain' }} 
        />
      </div>

      <div style={{ flex: 1, padding: '0.75rem', overflowY: 'auto' }}>
        {NAV.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '0.625rem',
              padding: '0.5rem 0.75rem',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              fontWeight: 500,
              textDecoration: 'none',
              marginBottom: '0.125rem',
              transition: '180ms',
              color: isActive ? 'var(--color-primary)' : 'var(--color-text-muted)',
              background: isActive
                ? 'color-mix(in oklch, var(--color-primary) 10%, transparent)'
                : 'transparent',
            })}
          >
            <Icon size={15} />
            {label}
          </NavLink>
        ))}
      </div>

      <div style={{ padding: '0.75rem', borderTop: '1px solid var(--color-divider)' }}>
        <div
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: '0.5rem',
            background: 'color-mix(in oklch, var(--color-success) 10%, transparent)',
            border: '1px solid color-mix(in oklch, var(--color-success) 20%, transparent)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              background: 'var(--color-success)',
              flexShrink: 0,
            }}
          />
          <span style={{ fontSize: '0.7rem', color: 'var(--color-success)', fontWeight: 600 }}>
            Sesión activa
          </span>
        </div>
      </div>
    </nav>
  )
}

function AppInner({ session }) {
  const [dark, setDark] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const location = useLocation()
  const toast = useToast()

  const store = useStore()
  const categories = store.categories || []
  const addSubscription = store.addSubscription
  const loadSubscriptions = store.loadSubscriptions

  useEffect(() => {
    if (!session?.user?.id) return

    loadSubscriptions?.().catch((error) => {
      console.error(error)
      toast('❌ Error cargando tus suscripciones')
    })
  }, [session?.user?.id, loadSubscriptions, toast])

  const toggleTheme = () => {
    const next = dark ? 'light' : 'dark'
    document.documentElement.setAttribute('data-theme', next)
    setDark(!dark)
  }

  const handleSaveSubscription = async (data) => {
    try {
      if (typeof addSubscription === 'function') {
        await addSubscription(data, session.user.id)
      }
      setAddOpen(false)
      toast('✅ Suscripción añadida')
    } catch (error) {
      console.error(error)
      toast('❌ No se pudo guardar la suscripción')
    }
  }

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) {
      toast(`❌ ${error.message}`)
      return
    }
    toast('👋 Sesión cerrada')
  }

  return (
    <>
      <Sidebar />

      <div style={{ marginLeft: 220, minHeight: '100dvh', background: 'var(--color-bg)' }}>
        <header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 30,
            background: 'var(--color-bg)',
            borderBottom: '1px solid var(--color-divider)',
            height: 56,
            padding: '0 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontWeight: 700, color: 'var(--color-text)', fontSize: '0.9375rem' }}>
              {TITLES[location.pathname] || 'SubTrack'}
            </span>
            {session?.user?.email && (
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                {session.user.email}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <button onClick={toggleTheme} style={iconBtn} aria-label="Cambiar tema">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              onClick={() => setAddOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375rem',
                padding: '0.4375rem 0.875rem',
                borderRadius: '0.5rem',
                background: 'var(--color-primary)',
                color: '#fff',
                border: 'none',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: 'pointer',
                transition: 'background 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--color-primary-hover)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'var(--color-primary)'
              }}
            >
              <Plus size={15} /> Nueva
            </button>

            <button
              onClick={handleLogout}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.4375rem 0.75rem',
                borderRadius: '0.5rem',
                background: 'transparent',
                color: 'var(--color-text-muted)',
                border: '1px solid var(--color-border)',
                fontWeight: 600,
                fontSize: '0.8125rem',
                cursor: 'pointer',
              }}
            >
              <LogOut size={15} /> Salir
            </button>
          </div>
        </header>

        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/suscripciones" element={<Subscriptions />} />
          <Route path="/calendario" element={<CalendarPage />} />
          <Route path="/analisis" element={<Analytics />} />
          <Route path="/ajustes" element={<SettingsPage />} />
        </Routes>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Nueva suscripción">
        <SubForm
          categories={categories}
          onSave={handleSaveSubscription}
          onCancel={() => setAddOpen(false)}
        />
      </Modal>

      <style>{`
        @media (max-width: 768px) {
          nav { display: none !important; }
          div[style*="margin-left: 220"] { margin-left: 0 !important; }
        }
      `}</style>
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

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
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
      <div
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--color-bg)',
          color: 'var(--color-text)',
        }}
      >
        Cargando...
      </div>
    )
  }

  if (!session) {
    return <Auth />
  }

  return (
    <BrowserRouter>
      <ToastProvider>
        <AppInner session={session} />
      </ToastProvider>
    </BrowserRouter>
  )
}

const iconBtn = {
  background: 'none',
  border: 'none',
  color: 'var(--color-text-muted)',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  padding: '0.25rem',
  borderRadius: '0.375rem',
  transition: 'color 0.2s ease',
}