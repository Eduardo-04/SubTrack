import { useStore } from '../store/useStore'
import { CYCLE_TO_MONTHLY, formatCurrency, formatDate, daysUntil, COLORS } from '../lib/utils'
import { CreditCard } from 'lucide-react'

function KPI({ label, value, sub, isUrgent }) {
  return (
    <div 
      className={isUrgent ? 'animate-pulse' : ''}
      style={{ 
        background: isUrgent ? '#fef2f2' : 'var(--color-surface)',
        border: isUrgent ? '1px solid #ef4444' : '1px solid color-mix(in oklch, var(--color-text) 8%, transparent)', 
        borderRadius: '0.75rem', 
        padding: '1.25rem 1.5rem',
        boxShadow: isUrgent ? '0 0 12px rgba(239, 68, 68, 0.3)' : 'none'
      }}
    >
      <p style={{ 
        fontSize: '0.7rem', 
        fontWeight: 700, 
        textTransform: 'uppercase', 
        letterSpacing: '0.06em', 
        color: isUrgent ? '#ef4444' : 'var(--color-text-muted)', 
        marginBottom: '0.5rem' 
      }}>
        {label}
      </p>
      <p style={{ 
        fontSize: '1.75rem', 
        fontWeight: 700, 
        color: isUrgent ? '#ef4444' : 'var(--color-text)', 
        fontVariantNumeric: 'tabular-nums' 
      }}>
        {value}
      </p>
      {sub && (
        <p style={{ 
          fontSize: '0.75rem', 
          color: isUrgent ? '#ef4444' : 'var(--color-text-muted)', 
          marginTop: '0.25rem' 
        }}>
          {sub}
        </p>
      )}
    </div>
  )
}

export default function Dashboard() {
  const { subscriptions, currency } = useStore()
  
  const subsSeguras = subscriptions || []
  const active = subsSeguras.filter(s => s.status === 'active')
  
  const monthly = active.reduce((sum, s) => sum + (s.price * (CYCLE_TO_MONTHLY[s.cycle] || 1)), 0)
  const annual = monthly * 12

  const upcoming = [...subsSeguras]
    .filter(s => s.status === 'active' && s.billingDate)
    .sort((a, b) => a.billingDate.localeCompare(b.billingDate))
    .slice(0, 6)

  // --- LÓGICA MEJORADA: Manejo de múltiples cobros el mismo día ---
  let nextSubName = '—'
  let nextSubDate = '—'
  let isNextUrgent = false

  if (upcoming.length > 0) {
    const closestDate = upcoming[0].billingDate
    // Buscamos cuántas suscripciones caen en ese mismo día exacto
    const subsSameDay = upcoming.filter(s => s.billingDate === closestDate)
    
    if (subsSameDay.length === 1) {
      nextSubName = subsSameDay[0].name
    } else {
      // Si hay más de una, mostramos "Nombre + X más"
      nextSubName = `${subsSameDay[0].name} +${subsSameDay.length - 1}`
    }
    
    nextSubDate = formatDate(closestDate)
    const daysToNext = daysUntil(closestDate)
    isNextUrgent = daysToNext !== null && daysToNext <= 1
  }

  const cats = {}
  active.forEach(s => {
    const cat = s.category || 'Otros'
    cats[cat] = (cats[cat] || 0) + (s.price * (CYCLE_TO_MONTHLY[s.cycle] || 1))
  })
  const sortedCats = Object.entries(cats).sort((a, b) => b[1] - a[1])
  const maxCat = sortedCats[0]?.[1] || 1

  return (
    <div style={{ padding: '1.5rem' }}>
      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
        <KPI label="Gasto mensual"  value={formatCurrency(monthly, currency)} sub={`${active.length} activas`} />
        <KPI label="Gasto anual"    value={formatCurrency(annual, currency)}  sub="proyectado" />
        <KPI label="Suscripciones"  value={subsSeguras.length}                sub={`${active.length} activas`} />
        <KPI 
          label="Próximo cobro"  
          value={nextSubName}          
          sub={nextSubDate} 
          isUrgent={isNextUrgent} 
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '1.25rem', alignItems: 'start' }}>
        {/* Lista de próximos cobros */}
        <div>
          <h2 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text)', marginBottom: '0.875rem' }}>Próximos cobros</h2>
          {!upcoming.length
            ? <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>No hay cobros próximos.</p>
            : <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {upcoming.map(s => {
                  const days = daysUntil(s.billingDate)
                  const urgent = days !== null && days <= 1
                  
                  return (
                    <div key={s.id} style={{ background: 'var(--color-surface)', border: '1px solid color-mix(in oklch, var(--color-text) 8%, transparent)', borderRadius: '0.75rem', padding: '0.875rem 1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ width: 36, height: 36, borderRadius: 8, background: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <CreditCard size={15} color="white" />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</p>
                        <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{formatDate(s.billingDate)}</p>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <p style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text)', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(s.price, currency)}</p>
                        <p style={{ fontSize: '0.7rem', color: urgent ? 'var(--color-error)' : 'var(--color-text-faint)' }}>
                          {days === 0 ? 'Hoy' : days === 1 ? 'Mañana' : `en ${days}d`}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
          }
        </div>

        {/* Desglose por categoría */}
        <div>
          <h2 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text)', marginBottom: '0.875rem' }}>Por categoría</h2>
          {!sortedCats.length
            ? <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Sin datos aún.</p>
            : sortedCats.map(([cat, val], i) => (
                <div key={cat} style={{ marginBottom: '0.875rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.3rem' }}>
                    <span style={{ color: 'var(--color-text-muted)' }}>{cat}</span>
                    <span style={{ color: 'var(--color-text)', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(val, currency)}</span>
                  </div>
                  <div style={{ height: 5, borderRadius: 99, background: 'var(--color-surface-offset)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', borderRadius: 99, background: COLORS[i % COLORS.length], width: `${(val / maxCat * 100).toFixed(1)}%`, transition: 'width 0.5s ease' }} />
                  </div>
                </div>
              ))
          }
        </div>
      </div>
    </div>
  )
}