import { useStore } from '../store/useStore'
import { CYCLE_TO_MONTHLY, formatCurrency, formatDate, daysUntil, COLORS } from '../lib/utils'
import { CreditCard, Clock3, TrendingUp } from 'lucide-react'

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

export default function Dashboard() {
  const { subscriptions = [], currency } = useStore()

  const active = subscriptions.filter((s) => s.status === 'active' && s.billingDate)

  const upcoming = active
    .map((s) => ({
      ...s,
      nextBillingDate: getNextBillingDate(s.billingDate, s.cycle),
    }))
    .sort((a, b) => a.nextBillingDate - b.nextBillingDate)

  const next = upcoming[0] || null
  const nextISO = next ? toISODate(next.nextBillingDate) : null
  const nextDays = nextISO ? daysUntil(nextISO) : null

  const todayOrTomorrow = upcoming.filter((s) => {
    const d = daysUntil(toISODate(s.nextBillingDate))
    return d !== null && d <= 1
  })

  const monthly = active.reduce(
    (sum, s) => sum + (s.price * (CYCLE_TO_MONTHLY[s.cycle] || 1)),
    0
  )

  return (
    <div style={{ padding: '1.5rem' }} className="dashboard-page">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          marginBottom: '1.25rem',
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

      <div className="dashboard-grid">
        <section style={{ ...panelStyle, display: 'flex', flexDirection: 'column' }}>
          <div style={sectionHead}>
            <h2 style={sectionTitle}>Hoy y mañana</h2>
            <span style={sectionMeta}>{todayOrTomorrow.length} pendientes</span>
          </div>

          {!todayOrTomorrow.length ? (
            <div style={emptyTodayState}>
              {/* Aquí se reemplaza el texto por la imagen del logo desde public */}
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
                  No hay cobros programados para hoy ni mañana.
                </p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {todayOrTomorrow.map((s) => {
                const iso = toISODate(s.nextBillingDate)
                const d = daysUntil(iso)

                return (
                  <div key={s.id} style={itemStyle}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        minWidth: 0,
                      }}
                    >
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 999,
                          background: s.color || COLORS[0],
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <p style={itemTitle}>{s.name}</p>
                        <p style={itemSub}>{formatDate(iso)}</p>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <p style={itemAmount}>{formatCurrency(s.price, currency)}</p>
                      <p
                        style={{
                          ...itemSub,
                          color: d === 0 ? 'var(--color-error)' : 'var(--color-text-muted)',
                        }}
                      >
                        {d === 0 ? 'Hoy' : 'Mañana'}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section style={panelStyle}>
          <div style={sectionHead}>
            <h2 style={sectionTitle}>Estado general</h2>
            <span style={sectionMeta}>Resumen corto</span>
          </div>

          <div style={{ display: 'grid', gap: '0.75rem' }}>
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
          </div>
        </section>
      </div>

      <style>{`
        .dashboard-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.8fr);
          gap: 1rem;
          /* Se elimina 'align-items: start' para que ambos paneles estiren a la misma altura */
        }

        @media (max-width: 1100px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 640px) {
          .dashboard-page {
            padding: 1rem !important;
          }
        }
      `}</style>
    </div>
  )
}

function getNextBillingDate(billingDate, cycle) {
  const today = new Date()
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const start = new Date(billingDate + 'T00:00:00')
  let current = new Date(start)

  while (current < base) {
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
  background: 'var(--color-surface-2)',
  border: '1px solid color-mix(in oklch, var(--color-text) 6%, transparent)',
  borderRadius: '0.85rem',
  padding: '0.875rem 1rem',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '0.75rem',
  minWidth: 0,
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
  flex: 1, // Permite que se expanda para rellenar la altura del panel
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

// Actualizado para funcionar con un elemento <img>
const emptyWatermark = {
  position: 'absolute',
  inset: 0,
  margin: 'auto',
  width: '150px', // Ajusta este tamaño al que mejor se vea con tu logo
  height: 'auto',
  opacity: 0.05, // Mantiene el efecto sutil de marca de agua
  userSelect: 'none',
  pointerEvents: 'none',
  filter: 'grayscale(100%)', // Opcional: quita el color del logo si prefieres que se vea gris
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