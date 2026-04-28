import { useState, useEffect } from 'react'
import { useStore } from '../store/useStore'
import { useToast } from '../components/ui/Toast'
import {
  Plus,
  Database,
  LogOut,
  User,
  CreditCard,
  Tags,
  AlertTriangle,
  Camera,
  Loader2,
  BadgeCheck,
  Shield,
  Mail,
  Calendar,
  Edit2,
  Check,
} from 'lucide-react'
import Button from '../components/ui/Button'
import { supabase } from '../services/supabase'

export default function Settings() {
  const store = useStore()
  const {
    currency,
    setCurrency,
    categories,
    addCategory,
    removeCategory,
    loadSubscriptions,
    clearAll,
  } = store

  const toast = useToast()

  const [newCat, setNewCat] = useState('')
  const [user, setUser] = useState(null)
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [savingName, setSavingName] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState(null)
  const [isEditingName, setIsEditingName] = useState(false)
  const [tempName, setTempName] = useState('')

  useEffect(() => {
    getInitialData()
  }, [])

  const getInitialData = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        setUser(user)
        setFullName(user.user_metadata?.full_name || '')
        setTempName(user.user_metadata?.full_name || '')
        setAvatarUrl(user.user_metadata?.avatar_url || null)
      }
    } catch (error) {
      console.error(error)
      toast('❌ Error al cargar los datos del perfil')
    }
  }

  const handleUpdateName = async () => {
    if (!tempName.trim()) {
      toast('❌ El nombre no puede estar vacío')
      return
    }

    try {
      setSavingName(true)

      const { error } = await supabase.auth.updateUser({
        data: { full_name: tempName.trim() },
      })

      if (error) throw error

      setFullName(tempName.trim())
      setIsEditingName(false)
      toast('✅ Nombre actualizado')
    } catch (error) {
      console.error(error)
      toast('❌ Error al actualizar')
    } finally {
      setSavingName(false)
    }
  }

  const uploadAvatar = async (event) => {
    const input = event.target

    try {
      if (!user) {
        toast('❌ No hay usuario autenticado')
        return
      }

      if (!input.files || input.files.length === 0) {
        return
      }

      setUploading(true)

      const file = input.files[0]

      if (!file.type.startsWith('image/')) {
        toast('❌ Solo se permiten imágenes')
        return
      }

      if (file.size > 2 * 1024 * 1024) {
        toast('❌ La imagen no debe superar los 2MB')
        return
      }

      const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(fileExt) ? fileExt : 'jpg'
      const timestamp = Date.now()
      const newFilePath = `${user.id}/avatar_${timestamp}.${safeExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatar')
        .upload(newFilePath, file, {
          upsert: false,
          cacheControl: '3600',
        })

      if (uploadError) throw uploadError

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatar').getPublicUrl(newFilePath)

      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl },
      })

      if (updateError) throw updateError

      const { data: files, error: listError } = await supabase.storage
        .from('avatar')
        .list(`${user.id}/`, {
          limit: 100,
          offset: 0,
          sortBy: { column: 'name', order: 'asc' },
        })

      if (listError) throw listError

      const filesToDelete = (files || [])
        .map((f) => `${user.id}/${f.name}`)
        .filter((path) => path !== newFilePath)

      if (filesToDelete.length > 0) {
        const { error: removeError } = await supabase.storage
          .from('avatar')
          .remove(filesToDelete)

        if (removeError) {
          console.error('Error al borrar avatars anteriores:', removeError)
        }
      }

      setAvatarUrl(publicUrl)
      toast('✅ Foto actualizada correctamente')
    } catch (error) {
      console.error(error)
      toast(`❌ Error al subir la foto: ${error.message || 'inténtalo de nuevo'}`)
    } finally {
      setUploading(false)
      input.value = ''
    }
  }

  const handleSync = async () => {
    setLoading(true)
    try {
      await loadSubscriptions()
      toast('✅ Datos sincronizados')
    } catch (error) {
      console.error(error)
      toast('❌ Error al sincronizar')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    const confirm = window.confirm('¿Estás seguro de que quieres cerrar sesión?')
    if (!confirm) return
    
    await supabase.auth.signOut()
    toast('👋 Sesión cerrada')
    setTimeout(() => {
      window.location.href = '/'
    }, 500)
  }

  const handleAddCat = () => {
    const value = newCat.trim()
    if (!value || categories.includes(value)) return

    addCategory(value)
    setNewCat('')
    toast(`✅ Categoría "${value}" añadida`)
  }

  const deleteAccount = async () => {
    if (!confirm('⚠️ ¿Estás seguro? Esta acción es irreversible. Se borrará tu cuenta y TODOS tus datos.')) return

    try {
      setLoading(true)

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        try {
          const { data: files } = await supabase.storage
            .from('avatar')
            .list(`${user.id}/`)

          if (files && files.length > 0) {
            const filesToDelete = files.map((f) => `${user.id}/${f.name}`)

            await supabase.storage
              .from('avatar')
              .remove(filesToDelete)
          }
        } catch (e) {
          console.log('No se pudieron eliminar las fotos:', e)
        }

        await supabase.from('subscriptions').delete().eq('user_id', user.id)

        const { error } = await supabase.rpc('delete_account')
        if (error) throw error
      }

      if (typeof clearAll === 'function') clearAll()

      toast('🗑️ Cuenta eliminada')
      await supabase.auth.signOut()
      window.location.href = '/'
    } catch (error) {
      console.error(error)
      toast(`❌ Error: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  // Formatear fecha de registro
  const memberSince = user?.created_at 
    ? new Date(user.created_at).toLocaleDateString('es-MX', { year: 'numeric', month: 'long' })
    : ''

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Ajustes</h1>
        <p style={styles.subtitle}>Gestiona tu cuenta y preferencias</p>
      </div>

      {/* Tarjeta de Perfil - Nuevo diseño tipo hero */}
      <div style={profileStyles.card}>
        {/* Fondo decorativo */}
        <div style={profileStyles.backgroundDecoration} />
        
        <div style={profileStyles.content}>
          {/* Avatar */}
          <div style={profileStyles.avatarSection}>
            <div style={profileStyles.avatarWrapper}>
              <div style={profileStyles.avatarContainer}>
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" style={profileStyles.avatar} />
                ) : (
                  <div style={profileStyles.avatarPlaceholder}>
                    {fullName?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
                  </div>
                )}
                <label style={profileStyles.uploadBtn}>
                  {uploading ? <Loader2 size={14} className="spin" /> : <Camera size={14} />}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={uploadAvatar}
                    disabled={uploading}
                    hidden
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Información del usuario */}
          <div style={profileStyles.infoSection}>
            {/* Nombre */}
            <div style={profileStyles.nameSection}>
              {isEditingName ? (
                <div style={profileStyles.editNameContainer}>
                  <input
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    placeholder="Tu nombre completo"
                    autoFocus
                    style={profileStyles.nameInput}
                  />
                  <button
                    onClick={handleUpdateName}
                    disabled={savingName}
                    style={profileStyles.saveButton}
                  >
                    {savingName ? <Loader2 size={16} className="spin" /> : <Check size={16} />}
                  </button>
                  <button
                    onClick={() => {
                      setIsEditingName(false)
                      setTempName(fullName)
                    }}
                    style={profileStyles.cancelButton}
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div style={profileStyles.nameDisplay}>
                  <h2 style={profileStyles.name}>{fullName || 'Usuario'}</h2>
                  <button
                    onClick={() => setIsEditingName(true)}
                    style={profileStyles.editButton}
                  >
                    <Edit2 size={14} />
                  </button>
                </div>
              )}
            </div>

            {/* Email */}
            <div style={profileStyles.detailItem}>
              <div style={profileStyles.detailIcon}>
                <Mail size={14} />
              </div>
              <div>
                <p style={profileStyles.detailLabel}>Correo electrónico</p>
                <p style={profileStyles.detailValue}>{user?.email}</p>
              </div>
            </div>

            {/* Miembro desde */}
            <div style={profileStyles.detailItem}>
              <div style={profileStyles.detailIcon}>
                <Calendar size={14} />
              </div>
              <div>
                <p style={profileStyles.detailLabel}>Miembro desde</p>
                <p style={profileStyles.detailValue}>{memberSince || 'Reciente'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Preferencias Regionales */}
      <Section icon={CreditCard} title="Preferencias Regionales">
        <label style={styles.label}>MONEDA PRINCIPAL</label>
        <select
          style={styles.select}
          value={currency}
          onChange={(e) => {
            setCurrency(e.target.value)
            toast('💱 Moneda actualizada')
          }}
        >
          <option value="MXN">MXN — Peso mexicano</option>
          <option value="USD">USD — Dólar estadounidense</option>
          <option value="EUR">EUR — Euro</option>
          <option value="COP">COP — Peso colombiano</option>
          <option value="ARS">ARS — Peso argentino</option>
        </select>
      </Section>

      {/* Categorías */}
      <Section icon={Tags} title="Mis Categorías">
        <p style={styles.desc}>Añade o elimina etiquetas para organizar tus suscripciones</p>

        <div style={styles.tags}>
          {categories.map((c) => (
            <div key={c} style={styles.tag}>
              <span>{c}</span>
              <button onClick={() => removeCategory(c)} style={styles.tagDelete}>✕</button>
            </div>
          ))}
        </div>

        <div style={styles.addCatRow}>
          <input
            style={{ ...styles.input, flex: 1 }}
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            placeholder="Nueva categoría..."
            onKeyDown={(e) => e.key === 'Enter' && handleAddCat()}
          />
          <Button onClick={handleAddCat} style={styles.iconBtn}>
            <Plus size={18} />
          </Button>
        </div>
      </Section>

      {/* Datos y Sincronización */}
      <Section icon={Database} title="Datos y Sincronización">
        <p style={styles.desc}>Descarga la última versión de tus datos guardados en la nube</p>
        <Button onClick={handleSync} disabled={loading} style={styles.syncBtn}>
          <Database size={16} /> {loading ? 'Sincronizando...' : 'Forzar sincronización'}
        </Button>
      </Section>

      {/* Seguridad y Cierre de Sesión */}
      <Section icon={Shield} title="Seguridad">
        <p style={styles.desc}>Cierra tu sesión actual de forma segura</p>
        <Button onClick={handleLogout} style={styles.logoutBtn}>
          <LogOut size={16} /> Cerrar sesión
        </Button>
      </Section>

      {/* Zona de peligro */}
      <Section icon={AlertTriangle} title="Zona de peligro" danger>
        <p style={styles.desc}>Elimina tu cuenta permanentemente. Esta acción no se puede deshacer.</p>
        <Button variant="danger" onClick={deleteAccount} disabled={loading} style={styles.dangerBtn}>
          {loading ? 'Procesando...' : 'Borrar mi cuenta para siempre'}
        </Button>
      </Section>

      <style>{`
        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        input:focus, select:focus {
          border-color: var(--color-primary) !important;
          outline: none;
          box-shadow: 0 0 0 3px color-mix(in oklch, var(--color-primary) 15%, transparent);
        }

        button:active {
          transform: scale(0.98);
        }
      `}</style>
    </div>
  )
}

function Section({ icon: Icon, title, children, danger }) {
  return (
    <section style={sectionStyles.container(danger)}>
      <div style={sectionStyles.header}>
        <div style={sectionStyles.icon(danger)}>
          <Icon size={18} color={danger ? '#ef4444' : 'var(--color-primary)'} />
        </div>
        <h3 style={sectionStyles.title(danger)}>{title}</h3>
      </div>
      {children}
    </section>
  )
}

// Estilos principales
const styles = {
  container: {
    padding: '1rem',
    maxWidth: '100%',
    width: '100%',
  },
  header: {
    marginBottom: '1.5rem',
    textAlign: 'left',
  },
  title: {
    fontSize: '1.75rem',
    fontWeight: 800,
    color: 'var(--color-text)',
    margin: '0 0 0.25rem 0',
    textAlign: 'left',
  },
  subtitle: {
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)',
    margin: 0,
    textAlign: 'left',
  },
  label: {
    fontSize: '0.65rem',
    fontWeight: 700,
    color: 'var(--color-text-muted)',
    letterSpacing: '0.5px',
    textAlign: 'left',
    display: 'block',
    marginBottom: '0.5rem',
  },
  select: {
    padding: '0.65rem 0.875rem',
    background: 'var(--color-bg)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.75rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    width: '100%',
    textAlign: 'left',
  },
  input: {
    padding: '0.65rem 0.875rem',
    background: 'var(--color-bg)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.75rem',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    width: '100%',
    textAlign: 'left',
  },
  desc: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)',
    marginBottom: '1rem',
    lineHeight: 1.5,
    textAlign: 'left',
  },
  tags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginBottom: '1rem',
    justifyContent: 'flex-start',
  },
  tag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    background: 'var(--color-bg)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    padding: '0.3rem 0.4rem 0.3rem 0.7rem',
    fontSize: '0.8rem',
    fontWeight: 500,
  },
  tagDelete: {
    background: 'none',
    border: 'none',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    padding: '2px',
    fontSize: '0.7rem',
    borderRadius: '4px',
  },
  addCatRow: {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'center',
  },
  iconBtn: {
    padding: '0 0.85rem',
    width: '42px',
    height: '42px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncBtn: {
    width: '100%',
    padding: '0.7rem',
  },
  logoutBtn: {
    width: '100%',
    padding: '0.7rem',
    background: '#ef4444',
    color: 'white',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    fontSize: '0.875rem',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.2s',
    borderRadius: '0.75rem',
  },
  dangerBtn: {
    width: '100%',
    padding: '0.7rem',
  },
}

// Estilos específicos para la tarjeta de perfil
const profileStyles = {
  card: {
    position: 'relative',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-divider)',
    borderRadius: '1.25rem',
    marginBottom: '1.5rem',
    overflow: 'hidden',
  },
  backgroundDecoration: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '100px',
    background: 'linear-gradient(135deg, color-mix(in oklch, var(--color-primary) 15%, transparent) 0%, color-mix(in oklch, var(--color-primary) 5%, transparent) 100%)',
  },
  content: {
    position: 'relative',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: '2rem',
    flexWrap: 'wrap',
  },
  avatarSection: {
    flexShrink: 0,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarContainer: {
    position: 'relative',
    width: '100px',
    height: '100px',
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: '1rem',
    objectFit: 'cover',
    border: '3px solid var(--color-primary)',
    boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: '1rem',
    background: 'linear-gradient(135deg, var(--color-primary) 0%, color-mix(in oklch, var(--color-primary) 50%, black) 100%)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '2.5rem',
    fontWeight: 700,
    border: '3px solid var(--color-primary)',
    boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
  },
  uploadBtn: {
    position: 'absolute',
    bottom: '-5px',
    right: '-5px',
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.2s ease',
  },
  infoSection: {
    flex: 1,
    minWidth: '200px',
  },
  nameSection: {
    marginBottom: '1rem',
  },
  nameDisplay: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  name: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: 'var(--color-text)',
    margin: 0,
  },
  editButton: {
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    width: '32px',
    height: '32px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: 'var(--color-text-muted)',
    transition: 'all 0.2s',
  },
  editNameContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  nameInput: {
    padding: '0.65rem 0.875rem',
    background: 'var(--color-bg)',
    border: '2px solid var(--color-primary)',
    borderRadius: '0.75rem',
    color: 'var(--color-text)',
    fontSize: '1rem',
    fontWeight: 600,
    width: '250px',
    outline: 'none',
  },
  saveButton: {
    background: '#10b981',
    border: 'none',
    borderRadius: '0.5rem',
    width: '36px',
    height: '36px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: 'white',
    transition: 'all 0.2s',
  },
  cancelButton: {
    background: '#ef4444',
    border: 'none',
    borderRadius: '0.5rem',
    width: '36px',
    height: '36px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: 'white',
    transition: 'all 0.2s',
  },
  detailItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '0.75rem',
  },
  detailIcon: {
    width: '32px',
    height: '32px',
    borderRadius: '0.5rem',
    background: 'color-mix(in oklch, var(--color-primary) 10%, transparent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  detailLabel: {
    fontSize: '0.65rem',
    fontWeight: 600,
    color: 'var(--color-text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    margin: 0,
  },
  detailValue: {
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--color-text)',
    margin: '0.15rem 0 0 0',
  },
}

const sectionStyles = {
  container: (danger) => ({
    background: 'var(--color-surface)',
    border: `1px solid ${danger ? 'rgba(239, 68, 68, 0.2)' : 'var(--color-divider)'}`,
    borderRadius: '1rem',
    padding: '1.25rem',
    marginBottom: '1rem',
    width: '100%',
    textAlign: 'left',
  }),
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.7rem',
    marginBottom: '1.25rem',
    justifyContent: 'flex-start',
  },
  icon: (danger) => ({
    width: '32px',
    height: '32px',
    borderRadius: '0.6rem',
    background: danger ? 'rgba(239, 68, 68, 0.1)' : 'rgba(var(--color-primary-rgb), 0.1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  }),
  title: (danger) => ({
    fontSize: '1rem',
    fontWeight: 700,
    color: danger ? '#ef4444' : 'var(--color-text)',
    margin: 0,
    textAlign: 'left',
  }),
}