import { useState, useEffect } from 'react'
import { useStore } from '../store/useStore'
import { CYCLE_TO_MONTHLY, formatCurrency, formatDate, daysUntil, COLORS } from '../lib/utils'
import { CreditCard, Clock3, TrendingUp, CheckCircle, Loader2, Sparkles, CheckCheck, AlertCircle } from 'lucide-react'

function KPI({ label, value, sub, icon: Icon, tone = 'default' }) {
  const toneStyles = {
    default: {
      background: 'var(--color-surface)',
      border: '1px solid color-mix(in oklch, var(--color-text) 8%, transparent)',
      valueColor: 'var(--color-text)',
      labelColor: 'var(--color-text-muted)',
      iconBg: 'var(--color-surface-offset)',
      iconColor: 'var(--color-primary)',
    },
    accent: {
      background: 'color-mix(in oklch, var(--color-primary) 7%, var(--color-surface))',
      border: '1px solid color-mix(in oklch, var(--color-primary) 18%, transparent)',
      valueColor: 'var(--color-text)',
      labelColor: 'var(--color-text-muted)',
      iconBg: 'color-mix(in oklch, var(--color-primary) 12%, var(--color-surface))',
      iconColor: 'var(--color-primary)',
    },
    urgent: {
      background: 'color-mix(in oklch, var(--color-error) 8%, var(--color-surface))',
      border: '1px solid color-mix(in oklch, var(--color-error) 22%, transparent)',
      valueColor: 'var(--color-error)',
      labelColor: 'var(--color-error)',
      iconBg: 'color-mix(in oklch, var(--color-error) 14%, var(--color-surface))',
      iconColor: 'var(--color-error)',
    },
  }

  const t = toneStyles[tone] || toneStyles.default

  return (
    <div
      style={{
        background: t.background,
        border: t.border,
        borderRadius: '0.875rem',
        padding: '1rem',
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '0.75rem',
        }}
      >
        {Icon ? (
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '0.75rem',
              background: t.iconBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Icon size={18} color={t.iconColor} />
          </div>
        ) : null}

        <p
          style={{
            fontSize: '0.7rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: t.labelColor,
            margin: 0,
          }}
        >
          {label}
        </p>
      </div>

      <p
        style={{
          fontSize: 'clamp(1.25rem, 2vw, 1.85rem)',
          fontWeight: 800,
          color: t.valueColor,
          fontVariantNumeric: 'tabular-nums',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          margin: 0,
          lineHeight: 1.1,
        }}
      >
        {value}
      </p>

      {sub && (
        <p
          style={{
            fontSize: '0.75rem',
            color: 'var(--color-text-muted)',
            marginTop: '0.35rem',
          }}
        >
          {sub}
        </p>
      )}
    </div>
  )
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

// ========== FUNCIONES DE FECHAS CORREGIDAS ==========

// Obtiene la fecha base original (sin avanzar)
function getBaseBillingDate(billingDate) {
  return new Date(billingDate + 'T00:00:00')
}

// Obtiene la siguiente fecha de cobro (avanza hasta hoy o futuro)
function getNextBillingDate(billingDate, cycle) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const start = new Date(billingDate + 'T00:00:00')
  let current = new Date(start)

  while (current < today) {
    current = addCycle(current, cycle)
  }

  return current
}

function addCycle(date, cycle) {
  const newDate = new Date(date)
  const currentDay = newDate.getDate()

  switch (cycle) {
    case 'weekly':
      newDate.setDate(newDate.getDate() + 7)
      break
    case 'monthly':
      newDate.setMonth(newDate.getMonth() + 1)
      if (newDate.getDate() !== currentDay) newDate.setDate(0)
      break
    case 'biannual':
      newDate.setMonth(newDate.getMonth() + 6)
      if (newDate.getDate() !== currentDay) newDate.setDate(0)
      break
    case 'annual':
      newDate.setFullYear(newDate.getFullYear() + 1)
      break
    default:
      break
  }

  return newDate
}

function toISODate(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10)
}

// Calcula días desde una fecha base
function daysFromDate(date) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.ceil((date - today) / (1000 * 60 * 60 * 24))
}

export default function Dashboard() {
  const { 
    subscriptions = [], 
    currency, 
    confirmPayment, 
    loadingSubscriptions,
    userId,
    payments = [],
    fetchPaymentHistory
  } = useStore()
  
  const [confirmingId, setConfirmingId] = useState(null)
  const [successId, setSuccessId] = useState(null)
  const [toast, setToast] = useState(null)

  // Cargar historial de pagos al montar
  useEffect(() => {
    if (userId) {
      fetchPaymentHistory()
    }
  }, [userId, fetchPaymentHistory])

  // Función para verificar si una suscripción ya fue pagada este mes
  const isAlreadyPaidThisMonth = (subscriptionId, currentDate) => {
    const currentMonth = currentDate.getMonth()
    const currentYear = currentDate.getFullYear()
    
    return payments.some(payment => {
      if (payment.subscriptionId !== subscriptionId) return false
      const paymentDate = new Date(payment.paidAt)
      return paymentDate.getMonth() === currentMonth && 
             paymentDate.getFullYear() === currentYear
    })
  }

  const active = subscriptions.filter((s) => s.status === 'active' && s.billingDate)

  // Calcular upcoming con dos fechas: original (para vencidos) y próxima (para futuros)
  const upcoming = active
    .map((s) => {
      const originalDate = getBaseBillingDate(s.billingDate)
      const nextDate = getNextBillingDate(s.billingDate, s.cycle)
      return {
        ...s,
        originalBillingDate: originalDate,
        nextBillingDate: nextDate,
      }
    })
    .sort((a, b) => a.nextBillingDate - b.nextBillingDate)

  const next = upcoming[0] || null
  const nextISO = next ? toISODate(next.nextBillingDate) : null
  const nextDays = nextISO ? daysUntil(nextISO) : null

  // CLASIFICACIÓN DE COBROS usando la fecha ORIGINAL para vencidos
  const todayDate = new Date()
  todayDate.setHours(0, 0, 0, 0)

  const vencidos = upcoming.filter((s) => {
    const originalDate = s.originalBillingDate
    const isOverdue = originalDate < todayDate && !isAlreadyPaidThisMonth(s.id, todayDate)
    return isOverdue
  })

  const hoy = upcoming.filter((s) => {
    const days = daysFromDate(s.nextBillingDate)
    return days === 0 && !isAlreadyPaidThisMonth(s.id, todayDate) && s.originalBillingDate >= todayDate
  })

  const manana = upcoming.filter((s) => {
    const days = daysFromDate(s.nextBillingDate)
    return days === 1 && !isAlreadyPaidThisMonth(s.id, todayDate) && s.originalBillingDate >= todayDate
  })

  const proximos = upcoming.filter((s) => {
    const days = daysFromDate(s.nextBillingDate)
    return days > 1 && days <= 7 && !isAlreadyPaidThisMonth(s.id, todayDate) && s.originalBillingDate >= todayDate
  })

  const monthly = active.reduce(
    (sum, s) => sum + (s.price * (CYCLE_TO_MONTHLY[s.cycle] || 1)),
    0
  )

  const handleConfirmPayment = async (subscription) => {
    if (!userId) {
      setToast({ message: 'Error: Usuario no autenticado', type: 'error' })
      return
    }
    
    const today = new Date()
    if (isAlreadyPaidThisMonth(subscription.id, today)) {
      setToast({ message: `⚠️ ${subscription.name} ya fue pagado este mes`, type: 'error' })
      return
    }
    
    setConfirmingId(subscription.id)
    try {
      await confirmPayment(subscription, userId)
      
      setSuccessId(subscription.id)
      setToast({ message: `✅ Pago de ${subscription.name} confirmado`, type: 'success' })
      
      setTimeout(() => {
        setSuccessId(null)
      }, 1500)
    } catch (error) {
      console.error('❌ Error:', error)
      setToast({ message: `Error: ${error.message}`, type: 'error' })
    } finally {
      setConfirmingId(null)
    }
  }

  // Calcular días de atraso para mostrar
  const getOverdueDays = (originalDate) => {
    const diff = daysFromDate(originalDate)
    return Math.abs(diff)
  }

  // Componente reutilizable para renderizar items
  const renderPaymentItem = (s, type = 'normal') => {
    const isConfirming = confirmingId === s.id
    const isSuccess = successId === s.id
    const today = new Date()
    const alreadyPaid = isAlreadyPaidThisMonth(s.id, today)
    const isDisabled = isConfirming || loadingSubscriptions || alreadyPaid
    
    // Determinar si es vencido por la fecha original
    const isVencido = s.originalBillingDate < todayDate && !alreadyPaid
    const daysOverdue = isVencido ? getOverdueDays(s.originalBillingDate) : 0
    
    // Para mostrar la fecha correcta
    const displayDate = isVencido ? s.originalBillingDate : s.nextBillingDate
    const isoDate = toISODate(displayDate)
    const daysUntilDate = daysFromDate(displayDate)
    
    const bgColor = isVencido 
      ? 'color-mix(in oklch, var(--color-error) 10%, var(--color-surface-2))'
      : isSuccess 
        ? 'color-mix(in oklch, #10b981 15%, var(--color-surface-2))' 
        : alreadyPaid 
          ? 'color-mix(in oklch, #6b7280 10%, var(--color-surface-2))'
          : 'var(--color-surface-2)'
    
    const borderColor = isVencido
      ? '1px solid color-mix(in oklch, var(--color-error) 30%, transparent)'
      : '1px solid color-mix(in oklch, var(--color-text) 6%, transparent)'

    return (
      <div 
        key={s.id} 
        style={{
          ...itemStyle,
          background: bgColor,
          border: borderColor,
          animation: isSuccess ? 'successPulse 0.5s ease-out' : 'none',
          transition: 'all 0.3s ease',
          opacity: alreadyPaid ? 0.7 : 1,
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            minWidth: 0,
            width: '100%',
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              minWidth: 0,
              flex: 1,
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: isVencido ? 'var(--color-error)' : (s.color || COLORS[0]),
                flexShrink: 0,
                transition: 'all 0.3s ease',
                opacity: alreadyPaid ? 0.5 : 1,
              }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <p style={itemTitle}>
                {s.name}
                {alreadyPaid && (
                  <span style={{ 
                    marginLeft: '0.5rem', 
                    fontSize: '0.7rem', 
                    color: '#10b981',
                    fontWeight: 500 
                  }}>
                    ✓ Pagado este mes
                  </span>
                )}
                {isVencido && !alreadyPaid && (
                  <span style={{ 
                    marginLeft: '0.5rem', 
                    fontSize: '0.7rem', 
                    color: 'var(--color-error)',
                    fontWeight: 500 
                  }}>
                    ⚠️ {daysOverdue} {daysOverdue === 1 ? 'día' : 'días'} atrasado
                  </span>
                )}
              </p>
              <p style={itemSub}>{formatDate(isoDate)}</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexShrink: 0 }}>
            <div style={{ textAlign: 'right' }}>
              <p style={itemAmount}>{formatCurrency(s.price, currency)}</p>
              <p
                style={{
                  ...itemSub,
                  color: isVencido ? 'var(--color-error)' : (daysUntilDate === 0 ? 'var(--color-warning)' : 'var(--color-text-muted)'),
                  fontWeight: isVencido ? 600 : 400,
                }}
              >
                {isVencido 
                  ? `${daysOverdue} ${daysOverdue === 1 ? 'día' : 'días'} atrasado` 
                  : (daysUntilDate === 0 ? 'Hoy' : daysUntilDate === 1 ? 'Mañana' : `${daysUntilDate}d`)}
              </p>
            </div>

            <button
              onClick={() => handleConfirmPayment(s)}
              disabled={isDisabled}
              style={{
                background: alreadyPaid 
                  ? '#6b7280' 
                  : isSuccess 
                    ? '#10b981' 
                    : isVencido
                      ? 'var(--color-error)'
                      : 'var(--color-primary)',
                border: 'none',
                borderRadius: '0.5rem',
                padding: '0.5rem',
                cursor: isDisabled ? 'not-allowed' : 'pointer',
                opacity: isDisabled ? 0.5 : 1,
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 36,
                minHeight: 36,
                transform: isSuccess ? 'scale(1.1)' : 'scale(1)',
              }}
              title={alreadyPaid ? 'Ya fue pagado este mes' : 'Confirmar pago'}
            >
              {isConfirming ? (
                <Loader2 size={16} style={{ animation: 'spin 1s linear infinite', color: 'white' }} />
              ) : alreadyPaid ? (
                <CheckCheck size={16} color="white" />
              ) : isSuccess ? (
                <Sparkles size={16} color="white" style={{ animation: 'sparkle 0.5s ease-out' }} />
              ) : (
                <CheckCircle size={16} color="white" />
              )}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '1.5rem', width: '100%', maxWidth: '100%', overflowX: 'hidden' }} className="dashboard-page">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* 3 Barritas horizontales */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          marginBottom: '1.25rem',
          width: '100%',
        }}
      >
        <KPI
          label="Gasto mensual"
          value={formatCurrency(monthly, currency)}
          sub={`${active.length} activas`}
          icon={TrendingUp}
          tone="accent"
        />

        <KPI
          label="Suscripciones activas"
          value={active.length}
          sub={`${subscriptions.length} totales`}
          icon={Clock3}
        />

        <KPI
          label="Próximo cobro"
          value={next ? next.name : '—'}
          sub={
            next
              ? `${formatDate(nextISO)}${nextDays !== null ? ` • ${nextDays === 0 ? 'Hoy' : nextDays === 1 ? 'Mañana' : `en ${nextDays}d`}` : ''}`
              : 'Sin cobros próximos'
          }
          icon={CreditCard}
          tone={nextDays !== null && nextDays <= 1 ? 'urgent' : 'default'}
        />
      </div>

      {/* Sección de VENCIDOS - prioridad máxima */}
      {vencidos.length > 0 && (
        <section style={{ ...panelStyle, marginBottom: '1rem', border: '1px solid var(--color-error)' }}>
          <div style={sectionHead}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={18} style={{ color: 'var(--color-error)' }} />
              <h2 style={{ ...sectionTitle, color: 'var(--color-error)' }}>⚠️ Pagos Vencidos</h2>
            </div>
            <span style={{ ...sectionMeta, color: 'var(--color-error)', background: 'color-mix(in oklch, var(--color-error) 15%, transparent)', padding: '0.25rem 0.5rem', borderRadius: '2rem' }}>
              {vencidos.length} atrasado{vencidos.length > 1 ? 's' : ''}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', width: '100%' }}>
            {vencidos.map(s => renderPaymentItem(s, 'vencido'))}
          </div>
        </section>
      )}

      {/* Grid principal */}
      <div className="dashboard-grid">
        {/* Sección Próximos cobros */}
        <section style={{ ...panelStyle, display: 'flex', flexDirection: 'column', width: '100%', minWidth: 0 }}>
          <div style={sectionHead}>
            <h2 style={sectionTitle}>Próximos cobros</h2>
            <span style={sectionMeta}>{hoy.length + manana.length + proximos.length} pendientes</span>
          </div>

          {hoy.length === 0 && manana.length === 0 && proximos.length === 0 ? (
            <div style={emptyTodayState}>
              <img src="/logo1.png" alt="App Logo" style={emptyWatermark} />
              <div
                style={{
                  position: 'relative',
                  zIndex: 1,
                  textAlign: 'center',
                  maxWidth: 280,
                }}
              >
                <div style={emptyIconWrap}>
                  <CreditCard size={18} color="var(--color-text-muted)" />
                </div>
                <p style={emptyTitle}>Todo tranquilo por ahora</p>
                <p style={emptyDesc}>
                  No hay cobros programados para los próximos días.
                </p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', width: '100%' }}>
              {/* Hoy */}
              {hoy.length > 0 && (
                <>
                  <div style={{ marginTop: '0.25rem', marginBottom: '0.25rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--color-warning)', background: 'color-mix(in oklch, var(--color-warning) 15%, transparent)', padding: '0.2rem 0.5rem', borderRadius: '2rem' }}>🔥 HOY</span>
                  </div>
                  {hoy.map(s => renderPaymentItem(s, 'hoy'))}
                </>
              )}
              
              {/* Mañana */}
              {manana.length > 0 && (
                <>
                  <div style={{ marginTop: '0.25rem', marginBottom: '0.25rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--color-primary)', background: 'color-mix(in oklch, var(--color-primary) 15%, transparent)', padding: '0.2rem 0.5rem', borderRadius: '2rem' }}>📅 MAÑANA</span>
                  </div>
                  {manana.map(s => renderPaymentItem(s, 'manana'))}
                </>
              )}
              
              {/* Próximos 7 días */}
              {proximos.length > 0 && (
                <>
                  <div style={{ marginTop: '0.25rem', marginBottom: '0.25rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--color-text-muted)', background: 'var(--color-surface-offset)', padding: '0.2rem 0.5rem', borderRadius: '2rem' }}>📆 PRÓXIMOS DÍAS</span>
                  </div>
                  {proximos.map(s => renderPaymentItem(s, 'proximo'))}
                </>
              )}
            </div>
          )}
        </section>

        {/* Sección Estado general */}
        <section style={panelStyle}>
          <div style={sectionHead}>
            <h2 style={sectionTitle}>Estado general</h2>
            <span style={sectionMeta}>Resumen corto</span>
          </div>

          <div style={{ display: 'grid', gap: '0.75rem', width: '100%' }}>
            <div style={miniRow}>
              <span style={miniLabel}>Cobro más cercano</span>
              <strong style={miniValue}>{next ? formatDate(nextISO) : '—'}</strong>
            </div>

            <div style={miniRow}>
              <span style={miniLabel}>Suscripciones</span>
              <strong style={miniValue}>{subscriptions.length}</strong>
            </div>

            <div style={miniRow}>
              <span style={miniLabel}>Gasto mensual</span>
              <strong style={miniValue}>{formatCurrency(monthly, currency)}</strong>
            </div>
            
            {vencidos.length > 0 && (
              <div style={{ ...miniRow, background: 'color-mix(in oklch, var(--color-error) 10%, transparent)', border: '1px solid color-mix(in oklch, var(--color-error) 20%, transparent)' }}>
                <span style={{ ...miniLabel, color: 'var(--color-error)' }}>Pagos atrasados</span>
                <strong style={{ ...miniValue, color: 'var(--color-error)' }}>{vencidos.length}</strong>
              </div>
            )}
          </div>
        </section>
      </div>

      <style>{`
        .dashboard-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.8fr);
          gap: 1rem;
          width: 100%;
        }

        @media (max-width: 1100px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
            gap: 1rem;
          }
        }

        @media (max-width: 768px) {
          .dashboard-page {
            padding: 1rem !important;
          }
        }

        @media (max-width: 640px) {
          .dashboard-page {
            padding: 0.875rem !important;
          }
        }

        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes successPulse {
          0% {
            transform: scale(1);
            background: var(--color-surface-2);
          }
          50% {
            transform: scale(1.02);
            background: color-mix(in oklch, #10b981 20%, var(--color-surface-2));
          }
          100% {
            transform: scale(1);
            background: var(--color-surface-2);
          }
        }

        @keyframes sparkle {
          0% {
            transform: scale(0) rotate(0deg);
            opacity: 0;
          }
          50% {
            transform: scale(1.2) rotate(180deg);
            opacity: 1;
          }
          100% {
            transform: scale(1) rotate(360deg);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  )
}

const panelStyle = {
  background: 'var(--color-surface)',
  border: '1px solid color-mix(in oklch, var(--color-text) 8%, transparent)',
  borderRadius: '1rem',
  padding: '1rem',
}

const sectionHead = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '0.75rem',
  marginBottom: '0.875rem',
  flexWrap: 'wrap',
}

const sectionTitle = {
  fontSize: '0.875rem',
  fontWeight: 800,
  color: 'var(--color-text)',
  margin: 0,
}

const sectionMeta = {
  fontSize: '0.75rem',
  color: 'var(--color-text-muted)',
}

const itemStyle = {
  borderRadius: '0.85rem',
  padding: '0.875rem 1rem',
  width: '100%',
}

const itemTitle = {
  fontSize: '0.875rem',
  fontWeight: 700,
  color: 'var(--color-text)',
  margin: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}

const itemSub = {
  fontSize: '0.75rem',
  color: 'var(--color-text-muted)',
  margin: '0.2rem 0 0 0',
}

const itemAmount = {
  fontSize: '0.875rem',
  fontWeight: 800,
  color: 'var(--color-text)',
  margin: 0,
  fontVariantNumeric: 'tabular-nums',
}

const miniRow = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '1rem',
  padding: '0.8rem 0.9rem',
  background: 'var(--color-surface-2)',
  borderRadius: '0.85rem',
  flexWrap: 'wrap',
}

const miniLabel = {
  fontSize: '0.78rem',
  color: 'var(--color-text-muted)',
}

const miniValue = {
  fontSize: '0.875rem',
  color: 'var(--color-text)',
  fontVariantNumeric: 'tabular-nums',
}

const emptyTodayState = {
  position: 'relative',
  flex: 1,
  minHeight: 188,
  borderRadius: '0.9rem',
  border: '1px dashed color-mix(in oklch, var(--color-text) 10%, transparent)',
  background:
    'linear-gradient(180deg, color-mix(in oklch, var(--color-primary) 5%, var(--color-surface)) 0%, var(--color-surface-2) 100%)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  padding: '1.5rem',
}

const emptyWatermark = {
  position: 'absolute',
  inset: 0,
  margin: 'auto',
  width: '150px',
  height: 'auto',
  opacity: 0.05,
  userSelect: 'none',
  pointerEvents: 'none',
  filter: 'grayscale(100%)',
}

const emptyIconWrap = {
  width: 40,
  height: 40,
  borderRadius: 999,
  margin: '0 auto 0.75rem auto',
  background: 'color-mix(in oklch, var(--color-text) 6%, var(--color-surface))',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}

const emptyTitle = {
  margin: 0,
  fontSize: '0.95rem',
  fontWeight: 700,
  color: 'var(--color-text)',
}

const emptyDesc = {
  margin: '0.4rem 0 0 0',
  fontSize: '0.8rem',
  color: 'var(--color-text-muted)',
}