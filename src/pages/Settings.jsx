import { useState, useEffect } from 'react'
import { useStore } from '../store/useStore'
import { useToast } from '../components/ui/Toast'
import { Plus, X, Database, LogOut } from 'lucide-react'
import Button from '../components/ui/Button'
import { supabase } from '../services/supabase'

const inp = { padding: '0.5rem 0.75rem', background: 'var(--color-surface-2, #201f1d)', border: '1px solid var(--color-border)', borderRadius: '0.5rem', color: 'var(--color-text)', fontSize: '0.875rem', outline: 'none', fontFamily: 'inherit' }
const sec = { background: 'var(--color-surface)', border: '1px solid color-mix(in oklch, var(--color-text) 8%, transparent)', borderRadius: '0.75rem', padding: '1.5rem', marginBottom: '1rem' }
const h3  = { fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text)', marginBottom: '0.75rem' }

export default function Settings() {
  const { currency, setCurrency, categories, addCategory, removeCategory, clearAll, loadSubscriptions } = useStore()
  const toast = useToast()
  const [newCat, setNewCat] = useState('')
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Obtener usuario actual
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) setUser(data.user)
    })
  }, [])

  const handleAddCat = () => {
    const v = newCat.trim()
    if (!v || categories.includes(v)) return
    addCategory(v)
    setNewCat('')
    toast(`✅ Categoría "${v}" añadida`)
  }

  const handleSyncFromSupabase = async () => {
    setLoading(true)
    try {
      await loadSubscriptions()
      toast('✅ Datos sincronizados desde Supabase')
    } catch (error) {
      console.error(error)
      toast('❌ Error al sincronizar')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) {
      toast(`❌ ${error.message}`)
      return
    }
    toast('👋 Sesión cerrada')
    // Recargar la página para volver al login
    window.location.href = '/'
  }

  return (
    <div style={{ padding: '1.5rem', maxWidth: 600 }}>

      {/* Información de usuario */}
      <section style={sec}>
        <h3 style={h3}>Cuenta</h3>
        {user && (
          <div style={{ marginBottom: '1rem' }}>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text)' }}>
              <strong>Email:</strong> {user.email}
            </p>
            <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              <strong>Usuario ID:</strong> {user.id.slice(0, 8)}...
            </p>
          </div>
        )}
        <Button variant="ghost" onClick={handleLogout} style={{ color: 'var(--color-error)' }}>
          <LogOut size={15} /> Cerrar sesión
        </Button>
      </section>

      {/* Moneda */}
      <section style={sec}>
        <h3 style={h3}>Moneda</h3>
        <select style={{ ...inp, maxWidth: 240 }} value={currency} onChange={e => { setCurrency(e.target.value); toast('💱 Moneda actualizada') }}>
          <option value="MXN">MXN — Peso mexicano</option>
          <option value="USD">USD — Dólar estadounidense</option>
          <option value="EUR">EUR — Euro</option>
          <option value="COP">COP — Peso colombiano</option>
          <option value="ARS">ARS — Peso argentino</option>
        </select>
      </section>

      {/* Categorías */}
      <section style={sec}>
        <h3 style={h3}>Categorías</h3>
        <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>Organiza tus suscripciones con categorías personalizadas.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
          {categories.map(c => (
            <div key={c} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', background: 'var(--color-surface-2, #201f1d)', border: '1px solid var(--color-border)', borderRadius: 99, padding: '0.25rem 0.625rem' }}>
              <span style={{ fontSize: '0.8125rem', color: 'var(--color-text)' }}>{c}</span>
              <button onClick={() => removeCategory(c)} style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', display: 'flex', padding: 0 }} aria-label={`Eliminar ${c}`}>
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input style={{ ...inp, flex: 1 }} value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="Nueva categoría..." onKeyDown={e => e.key === 'Enter' && handleAddCat()} />
          <Button onClick={handleAddCat}><Plus size={15} /></Button>
        </div>
      </section>

      {/* Supabase Sync */}
      <section style={sec}>
        <h3 style={h3}>Supabase / Sincronización</h3>
        <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
          Tus datos están guardados automáticamente en Supabase. Puedes forzar una sincronización manual aquí.
        </p>
        <Button onClick={handleSyncFromSupabase} disabled={loading}>
          <Database size={15} /> {loading ? 'Sincronizando...' : 'Sincronizar ahora'}
        </Button>
      </section>

      {/* Zona de peligro */}
      <section style={{ ...sec, background: 'color-mix(in oklch, var(--color-error) 5%, var(--color-surface))', borderColor: 'color-mix(in oklch, var(--color-error) 20%, transparent)' }}>
        <h3 style={{ ...h3, color: 'var(--color-error)' }}>Zona de peligro</h3>
        <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>Elimina todos tus datos locales y de Supabase. Esta acción no se puede deshacer.</p>
        <Button variant="danger" onClick={async () => { 
          if (confirm('¿Eliminar TODOS los datos? Esta acción es permanente.')) {
            try {
              // Eliminar todas las suscripciones del usuario
              const { data: { user } } = await supabase.auth.getUser()
              if (user) {
                const { error } = await supabase
                  .from('subscriptions')
                  .delete()
                  .eq('user_id', user.id)
                
                if (error) throw error
              }
              clearAll()
              toast('🗑️ Todos los datos han sido eliminados')
              // Recargar para actualizar la vista
              window.location.reload()
            } catch (error) {
              console.error(error)
              toast('❌ Error al eliminar los datos')
            }
          }
        }}>
          Eliminar todo
        </Button>
      </section>
    </div>
  )
}