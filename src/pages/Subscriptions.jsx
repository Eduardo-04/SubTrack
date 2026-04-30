import { useMemo, useState, useEffect } from 'react'
import { useStore } from '../store/useStore'
import { supabase } from '../services/supabase'
import {
  CYCLE_TO_MONTHLY,
  STATUS_CONFIG,
  CYCLE_LABEL,
  formatCurrency,
  formatDate,
} from '../lib/utils'
import SubCard from '../components/subscriptions/SubCard'
import SubForm from '../components/subscriptions/SubForm'
import Modal from '../components/ui/Modal'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import { useToast } from '../components/ui/Toast'
import { CreditCard, Trash2, Pencil, Inbox, CheckCircle, Loader2, Sparkles, Filter, ChevronDown, CalendarCheck, CalendarX } from 'lucide-react'

const inp = {
  width: '100%',
  padding: '0.75rem 0.875rem',
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: '0.5rem',
  color: 'var(--color-text)',
  fontSize: '0.875rem',
  outline: 'none',
  fontFamily: 'inherit',
  minHeight: 44,
}

// Componente de notificación toast
function Toast({ message, type = 'success', onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '2rem',
        right: '2rem',
        zIndex: 1000,
        animation: 'slideIn 0.3s ease-out',
      }}
    >
      <div
        style={{
          background: type === 'success' ? '#10b981' : '#ef4444',
          color: 'white',
          padding: '0.75rem 1.25rem',
          borderRadius: '0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
          fontSize: '0.875rem',
          fontWeight: 500,
        }}
      >
        {type === 'success' ? <CheckCircle size={18} /> : <Sparkles size={18} />}
        <span>{message}</span>
      </div>
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  )
}

export default function Subscriptions() {
  const {
    subscriptions = [],
    categories = [],
    currency,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    confirmPayment,
    payments = [],
    userId,
    fetchPaymentHistory,
  } = useStore()

  const toast = useToast()

  const [search, setSearch] = useState('')
  const [catFilter, setCat] = useState('')
  const [statusFilter, setStatus] = useState('')
  const [paidFilter, setPaidFilter] = useState('all') // 'all', 'paid', 'unpaid'
  const [showFilters, setShowFilters] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [detailOpen, setDetail] = useState(false)
  const [editing, setEditing] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [formKey, setFormKey] = useState(0)
  const [confirmingId, setConfirmingId] = useState(null)
  const [successId, setSuccessId] = useState(null)
  const [toastMsg, setToastMsg] = useState(null)

  // Cargar historial de pagos al montar
  useEffect(() => {
    if (userId) {
      fetchPaymentHistory()
    }
  }, [userId, fetchPaymentHistory])

  // Función para verificar si una suscripción ya fue pagada este mes
  const isAlreadyPaidThisMonth = (subscriptionId) => {
    const today = new Date()
    const currentMonth = today.getMonth()
    const currentYear = today.getFullYear()
    
    return payments.some(payment => {
      if (payment.subscriptionId !== subscriptionId) return false
      const paymentDate = new Date(payment.paidAt)
      return paymentDate.getMonth() === currentMonth && 
             paymentDate.getFullYear() === currentYear
    })
  }

  // Manejar confirmación de pago
  const handleConfirmPayment = async (subscription, e) => {
    if (e) e.stopPropagation()
    
    if (!userId) {
      setToastMsg({ message: 'Error: Usuario no autenticado', type: 'error' })
      return
    }
    
    const alreadyPaid = isAlreadyPaidThisMonth(subscription.id)
    if (alreadyPaid) {
      setToastMsg({ message: `⚠️ ${subscription.name} ya fue pagado este mes`, type: 'error' })
      return
    }
    
    setConfirmingId(subscription.id)
    try {
      await confirmPayment(subscription, userId)
      
      setSuccessId(subscription.id)
      setToastMsg({ message: `✅ Pago de ${subscription.name} confirmado`, type: 'success' })
      
      setTimeout(() => {
        setSuccessId(null)
      }, 1500)
    } catch (error) {
      console.error('❌ Error:', error)
      setToastMsg({ message: `Error: ${error.message}`, type: 'error' })
    } finally {
      setConfirmingId(null)
    }
  }

  // Filtrar suscripciones con todos los criterios
  const filtered = useMemo(() => {
    let result = subscriptions.filter((s) => {
      if (search && !s.name.toLowerCase().includes(search.toLowerCase())) return false
      if (catFilter && s.category !== catFilter) return false
      if (statusFilter && s.status !== statusFilter) return false
      return true
    })
    
    // Filtrar por estado de pago del mes
    if (paidFilter === 'paid') {
      result = result.filter(s => isAlreadyPaidThisMonth(s.id))
    } else if (paidFilter === 'unpaid') {
      result = result.filter(s => !isAlreadyPaidThisMonth(s.id) && s.status === 'active')
    }
    
    return result
  }, [subscriptions, search, catFilter, statusFilter, paidFilter, payments])

  const selected = subscriptions.find((s) => s.id === selectedId)

  // Estadísticas rápidas
  const stats = useMemo(() => {
    const total = subscriptions.length
    const paid = subscriptions.filter(s => isAlreadyPaidThisMonth(s.id)).length
    const unpaid = subscriptions.filter(s => !isAlreadyPaidThisMonth(s.id) && s.status === 'active').length
    
    return { total, paid, unpaid }
  }, [subscriptions, payments])

  const openCreate = () => {
    setEditing(null)
    setSelectedId(null)
    setDetail(false)
    setFormKey((k) => k + 1)
    setFormOpen(true)
  }

  const openEdit = (sub) => {
    setEditing(sub)
    setSelectedId(sub.id)
    setDetail(false)
    setFormKey((k) => k + 1)
    setFormOpen(true)
  }

  const openDetail = (sub) => {
    setSelectedId(sub.id)
    setDetail(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditing(null)
  }

  const closeDetail = () => {
    setDetail(false)
    setSelectedId(null)
  }

  const handleSave = async (data) => {
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        toast('❌ No se pudo identificar al usuario')
        return
      }

      if (editing?.id) {
        await updateSubscription({
          ...data,
          id: editing.id,
          user_id: editing.user_id || user.id,
        })
        toast('✅ Suscripción actualizada')
      } else {
        const cleanData = {
          ...data,
          user_id: user.id,
        }
        delete cleanData.id

        await addSubscription(cleanData, user.id)
        toast('✅ Suscripción añadida')
      }

      setFormOpen(false)
      setEditing(null)
      setSelectedId(null)
      setFormKey((k) => k + 1)
    } catch (error) {
      console.error(error)
      toast(`❌ ${error?.message || 'No se pudo guardar'}`)
    }
  }

  const handleDelete = async (id) => {
    const ok = confirm('¿Eliminar esta suscripción?')
    if (!ok) return

    try {
      await deleteSubscription(id)
      setDetail(false)
      setSelectedId(null)
      toast('🗑️ Suscripción eliminada')
    } catch (error) {
      console.error(error)
      toast('❌ No se pudo eliminar')
    }
  }

  return (
    <div className="subscriptions-page" style={{ padding: '1.5rem' }}>
      {/* Toast notification */}
      {toastMsg && (
        <Toast
          message={toastMsg.message}
          type={toastMsg.type}
          onClose={() => setToastMsg(null)}
        />
      )}

      {/* Header con estadísticas */}
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text)', margin: 0 }}>
            Suscripciones
          </h1>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center', background: 'var(--color-surface-2)', padding: '0.25rem 0.5rem', borderRadius: '0.5rem' }}>
              <span style={{ fontSize: '0.7rem', color: '#10b981' }}>✓ {stats.paid}</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>/</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--color-error)' }}>⚠️ {stats.unpaid}</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>/</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>📋 {stats.total}</span>
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.25rem 0.5rem',
                background: showFilters ? 'var(--color-primary)' : 'var(--color-surface-2)',
                border: '1px solid var(--color-divider)',
                borderRadius: '0.5rem',
                color: showFilters ? 'white' : 'var(--color-text-muted)',
                fontSize: '0.7rem',
                cursor: 'pointer',
              }}
            >
              <Filter size={12} />
              Filtros
              <ChevronDown size={10} style={{ transform: showFilters ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>
          </div>
        </div>
      </div>

      {/* Filtros expandibles */}
      {showFilters && (
        <div style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-divider)',
          borderRadius: '0.75rem',
          padding: '1rem',
          marginBottom: '1rem',
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {/* Filtro de búsqueda */}
            <input
              style={inp}
              placeholder="🔍 Buscar suscripción..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {/* Filtro de categoría */}
              <select
                style={inp}
                value={catFilter}
                onChange={(e) => setCat(e.target.value)}
              >
                <option value="">Todas las categorías</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              {/* Filtro de estado */}
              <select
                style={inp}
                value={statusFilter}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">Todos los estados</option>
                <option value="active">Activa</option>
                <option value="paused">Pausada</option>
                <option value="cancelled">Cancelada</option>
              </select>
            </div>

            {/* Filtro de pago */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                onClick={() => setPaidFilter('all')}
                style={{
                  flex: 1,
                  padding: '0.4rem',
                  borderRadius: '0.5rem',
                  background: paidFilter === 'all' ? 'var(--color-primary)' : 'var(--color-surface-2)',
                  color: paidFilter === 'all' ? 'white' : 'var(--color-text-muted)',
                  border: 'none',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.25rem',
                }}
              >
                📋 Todas
              </button>
              <button
                onClick={() => setPaidFilter('unpaid')}
                style={{
                  flex: 1,
                  padding: '0.4rem',
                  borderRadius: '0.5rem',
                  background: paidFilter === 'unpaid' ? 'var(--color-error)' : 'var(--color-surface-2)',
                  color: paidFilter === 'unpaid' ? 'white' : 'var(--color-error)',
                  border: paidFilter === 'unpaid' ? 'none' : '1px solid var(--color-divider)',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.25rem',
                }}
              >
                <CalendarX size={12} /> Por pagar ({stats.unpaid})
              </button>
              <button
                onClick={() => setPaidFilter('paid')}
                style={{
                  flex: 1,
                  padding: '0.4rem',
                  borderRadius: '0.5rem',
                  background: paidFilter === 'paid' ? '#10b981' : 'var(--color-surface-2)',
                  color: paidFilter === 'paid' ? 'white' : '#10b981',
                  border: paidFilter === 'paid' ? 'none' : '1px solid #10b981',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.25rem',
                }}
              >
                <CalendarCheck size={12} /> Pagadas ({stats.paid})
              </button>
            </div>

            {/* Reset filters */}
            {(search || catFilter || statusFilter || paidFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearch('')
                  setCat('')
                  setStatus('')
                  setPaidFilter('all')
                }}
                style={{
                  padding: '0.3rem',
                  background: 'var(--color-surface-2)',
                  border: '1px solid var(--color-divider)',
                  borderRadius: '0.5rem',
                  color: 'var(--color-text-muted)',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                }}
              >
                Limpiar todos los filtros
              </button>
            )}
          </div>
        </div>
      )}

      {/* Lista de suscripciones */}
      {!filtered.length ? (
        <div
          style={{
            textAlign: 'center',
            padding: '3rem 1.5rem',
            color: 'var(--color-text-muted)',
          }}
        >
          <Inbox
            size={40}
            style={{
              margin: '0 auto 1rem',
              display: 'block',
              color: 'var(--color-text-faint)',
            }}
          />

          <p style={{ fontSize: '0.875rem', margin: 0 }}>
            {paidFilter === 'paid' 
              ? 'No hay suscripciones pagadas este mes'
              : paidFilter === 'unpaid'
                ? '¡Todas tus suscripciones están al día! 🎉'
                : 'No hay suscripciones'}
          </p>

          <button
            onClick={openCreate}
            style={{
              marginTop: '0.625rem',
              color: 'var(--color-primary)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.875rem',
            }}
          >
            Añade una →
          </button>
        </div>
      ) : (
        <>
          {/* Result count */}
          <div style={{ marginBottom: '0.75rem', fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
            Mostrando {filtered.length} de {subscriptions.length} suscripciones
          </div>
          
          <div
            className="sub-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px,100%), 1fr))',
              gap: '1rem',
            }}
          >
            {filtered.map((s) => {
              const alreadyPaid = isAlreadyPaidThisMonth(s.id)
              const isConfirming = confirmingId === s.id
              const isSuccess = successId === s.id

              return (
                <SubCard
                  key={s.id}
                  sub={s}
                  currency={currency}
                  onClick={() => openDetail(s)}
                  alreadyPaid={alreadyPaid}
                  isConfirming={isConfirming}
                  isSuccess={isSuccess}
                  onConfirmPayment={(e) => handleConfirmPayment(s, e)}
                />
              )
            })}
          </div>
        </>
      )}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? 'Editar suscripción' : 'Nueva suscripción'}
      >
        <SubForm
          key={editing?.id ? `edit-${editing.id}-${formKey}` : `new-${formKey}`}
          initial={editing || null}
          categories={categories}
          onSave={handleSave}
          onCancel={closeForm}
        />
      </Modal>

      <Modal
        open={detailOpen && !!selected}
        onClose={closeDetail}
        title="Detalle"
      >
        {selected && (
          <DetailView
            sub={selected}
            currency={currency}
            onEdit={() => openEdit(selected)}
            onDelete={() => handleDelete(selected.id)}
            alreadyPaid={isAlreadyPaidThisMonth(selected.id)}
            onConfirmPayment={() => handleConfirmPayment(selected)}
            isConfirming={confirmingId === selected.id}
          />
        )}
      </Modal>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes successPulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.02); }
          100% { transform: scale(1); }
        }

        @keyframes sparkle {
          0% { transform: scale(0) rotate(0deg); opacity: 0; }
          50% { transform: scale(1.2) rotate(180deg); opacity: 1; }
          100% { transform: scale(1) rotate(360deg); opacity: 1; }
        }

        @media (max-width: 640px) {
          .subscriptions-page {
            padding: 1rem !important;
          }

          .sub-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  )
}

function DetailView({ sub, currency, onEdit, onDelete, alreadyPaid, onConfirmPayment, isConfirming }) {
  const statusCfg = STATUS_CONFIG[sub.status] || STATUS_CONFIG.active
  const monthly = sub.price * (CYCLE_TO_MONTHLY[sub.cycle] || 0)

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '1.25rem',
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 11,
            background: sub.color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            position: 'relative',
          }}
        >
          <CreditCard size={18} color="white" />
          {alreadyPaid && (
            <div
              style={{
                position: 'absolute',
                bottom: -4,
                right: -4,
                background: '#10b981',
                borderRadius: '50%',
                width: 18,
                height: 18,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px solid var(--color-surface)',
              }}
            >
              <CheckCircle size={10} color="white" />
            </div>
          )}
        </div>

        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <h3
              style={{
                fontSize: '1.125rem',
                fontWeight: 700,
                color: 'var(--color-text)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                margin: 0,
              }}
            >
              {sub.name}
            </h3>
            {alreadyPaid && (
              <Badge 
                label="Pagado este mes" 
                color="#10b981" 
              />
            )}
          </div>

          <div style={{ marginTop: '0.35rem' }}>
            <Badge label={statusCfg.label} color={statusCfg.color} />
          </div>
        </div>
      </div>

      <div
        className="detail-kpis"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.75rem',
          marginBottom: '1.25rem',
        }}
      >
        {[
          {
            label: 'Precio',
            value: formatCurrency(sub.price, currency),
            sub: CYCLE_LABEL[sub.cycle],
          },
          {
            label: 'Mensual equiv.',
            value: formatCurrency(monthly, currency),
            sub: `${formatCurrency(monthly * 12, currency)}/año`,
          },
        ].map((x) => (
          <div
            key={x.label}
            style={{
              background: 'var(--color-surface-2, #201f1d)',
              borderRadius: '0.5rem',
              padding: '0.875rem',
              minWidth: 0,
            }}
          >
            <p
              style={{
                fontSize: '0.7rem',
                color: 'var(--color-text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '0.25rem',
              }}
            >
              {x.label}
            </p>

            <p
              style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: 'var(--color-text)',
                fontVariantNumeric: 'tabular-nums',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                margin: 0,
              }}
            >
              {x.value}
            </p>

            <p
              style={{
                fontSize: '0.75rem',
                color: 'var(--color-text-muted)',
                marginTop: '0.2rem',
                marginBottom: 0,
              }}
            >
              {x.sub}
            </p>
          </div>
        ))}
      </div>

      {[
        ['Categoría', sub.category || '—'],
        ['Ciclo', CYCLE_LABEL[sub.cycle] || '—'],
        ['Próximo cobro', formatDate(sub.billingDate)],
        sub.notes ? ['Notas', sub.notes] : null,
      ]
        .filter(Boolean)
        .map(([k, v]) => (
          <div
            key={k}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderBottom: '1px solid var(--color-divider)',
              padding: '0.5rem 0',
              fontSize: '0.8125rem',
              gap: '1rem',
            }}
          >
            <span style={{ color: 'var(--color-text-muted)' }}>{k}</span>
            <span
              style={{
                color: 'var(--color-text)',
                fontWeight: 500,
                textAlign: 'right',
                maxWidth: '60%',
                overflowWrap: 'anywhere',
              }}
            >
              {v}
            </span>
          </div>
        ))}

      <div
        className="detail-actions"
        style={{
          display: 'flex',
          gap: '0.625rem',
          justifyContent: 'flex-end',
          marginTop: '1.25rem',
          flexWrap: 'wrap',
        }}
      >
        {sub.status === 'active' && !alreadyPaid && (
          <Button 
            variant="primary" 
            onClick={onConfirmPayment}
            disabled={isConfirming}
          >
            {isConfirming ? (
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <CheckCircle size={14} />
            )}
            {' '}Confirmar pago
          </Button>
        )}
        
        {alreadyPaid && (
          <Button variant="success" disabled>
            <CheckCircle size={14} /> Pagado este mes
          </Button>
        )}

        <Button variant="danger" onClick={onDelete}>
          <Trash2 size={14} /> Eliminar
        </Button>

        <Button variant="ghost" onClick={onEdit}>
          <Pencil size={14} /> Editar
        </Button>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @media (max-width: 640px) {
          .detail-kpis {
            grid-template-columns: 1fr !important;
          }

          .detail-actions {
            justify-content: stretch !important;
          }

          .detail-actions > * {
            flex: 1;
            justify-content: center;
          }
        }
      `}</style>
    </div>
  )
}