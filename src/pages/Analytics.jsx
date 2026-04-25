import { useMemo } from 'react'
import { useStore } from '../store/useStore'
import { CYCLE_TO_MONTHLY, CYCLE_LABEL, STATUS_CONFIG, formatCurrency, formatDate, COLORS } from '../lib/utils'
import Badge from '../components/ui/Badge'

// Función auxiliar de apoyo (puedes moverla a lib/utils si prefieres)
function getNextBillingDate(billingDate, cycle) {
  const today = new Date()
  const startDate = new Date(billingDate + 'T00:00:00')
  let next = new Date(startDate)
  
  // Ajustar al siguiente ciclo mientras sea menor a hoy
  while (next < today) {
    switch (cycle) {
      case 'weekly': next.setDate(next.getDate() + 7); break
      case 'monthly': next.setMonth(next.getMonth() + 1); break
      case 'biannual': next.setMonth(next.getMonth() + 6); break
      case 'annual': next.setFullYear(next.getFullYear() + 1); break
    }
  }
  return next
}

export default function Analytics() {
  const { subscriptions = [], currency } = useStore()
  const active = subscriptions.filter(s => s.status === 'active')

  const cats = {}
  active.forEach(s => {
    const cat = s.category || 'Otros'
    cats[cat] = (cats[cat] || 0) + s.price * CYCLE_TO_MONTHLY[s.cycle]
  })

  const sortedCats = Object.entries(cats).sort((a, b) => b[1] - a[1])
  const maxCat = sortedCats[0]?.[1] || 1

  const cycles = {}
  active.forEach(s => {
    cycles[s.cycle] = (cycles[s.cycle] || 0) + 1
  })
  const totalActive = active.length || 1

  return (
    <div className="analytics-page" style={{ padding: '1.5rem' }}>
      <div className="analytics-top-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
        {/* Gráfica Categorías */}
        <div style={card}>
          <h3 style={cardTitle}>Gasto por categoría (mensual)</h3>
          {!sortedCats.length ? <p style={empty}>Sin datos</p> : sortedCats.map(([cat, val], i) => (
            <div key={cat} style={{ marginBottom: '0.875rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem' }}>
                <span style={{ fontSize: '0.8125rem', color: 'var(--color-text)' }}>{cat}</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>{formatCurrency(val, currency)}</span>
              </div>
              <div style={{ height: 6, background: 'var(--color-surface-offset)', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{ height: '100%', background: COLORS[i % COLORS.length], width: `${((val / maxCat) * 100).toFixed(1)}%`, transition: 'width 0.5s ease' }} />
              </div>
            </div>
          ))}
        </div>

        {/* Distribución Ciclos */}
        <div style={card}>
          <h3 style={cardTitle}>Distribución de ciclos</h3>
          {!Object.keys(cycles).length ? <p style={empty}>Sin datos</p> : Object.entries(cycles).map(([cycle, count], i) => (
            <div key={cycle} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.875rem' }}>
              <div style={{ width: 36, height: 36, borderRadius: 99, background: COLORS[i % COLORS.length], display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'white' }}>{count}</span>
              </div>
              <div>
                <p style={{ fontSize: '0.875rem', color: 'var(--color-text)', fontWeight: 600 }}>{CYCLE_LABEL[cycle]}</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{((count / totalActive) * 100).toFixed(0)}% del total</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabla con fechas recalculadas */}
      <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-divider)' }}>
          <h3 style={{ ...cardTitle, marginBottom: 0 }}>Suscripciones próximas</h3>
        </div>
        <div className="analytics-table-wrap" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 760, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Servicio','Ciclo','Precio','Próximo cobro','Estado'].map(h => (
                  <th key={h} style={{ padding: '0.625rem 0.875rem', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-muted)', background: 'var(--color-surface)', borderBottom: '1px solid var(--color-divider)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subscriptions.map(s => {
                const statusCfg = STATUS_CONFIG[s.status] || STATUS_CONFIG.active
                // CALCULAMOS FECHA AQUÍ
                const nextDate = s.status === 'active' ? getNextBillingDate(s.billingDate, s.cycle) : null
                
                return (
                  <tr key={s.id} style={{ borderBottom: '1px solid var(--color-divider)' }}>
                    <td style={td}><span style={{ fontWeight: 600 }}>{s.name}</span></td>
                    <td style={td}>{CYCLE_LABEL[s.cycle]}</td>
                    <td style={td}>{formatCurrency(s.price, currency)}</td>
                    <td style={{ ...td, color: 'var(--color-primary)', fontWeight: 600 }}>
                      {nextDate ? formatDate(nextDate.toISOString().split('T')[0]) : '—'}
                    </td>
                    <td style={td}><Badge label={statusCfg.label} color={statusCfg.color} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// Estilos mantenidos
const card = { background: 'var(--color-surface)', border: '1px solid color-mix(in oklch, var(--color-text) 8%, transparent)', borderRadius: '0.75rem', padding: '1.25rem' }
const cardTitle = { fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }
const empty = { color: 'var(--color-text-muted)', fontSize: '0.8125rem' }
const td = { padding: '0.625rem 0.875rem', fontSize: '0.8125rem', color: 'var(--color-text-muted)' }