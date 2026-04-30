import { useMemo, useState } from 'react'
import { useStore } from '../store/useStore'
import { 
  CYCLE_TO_MONTHLY, CYCLE_LABEL, STATUS_CONFIG, 
  formatCurrency, formatDate, COLORS 
} from '../lib/utils'
import Badge from '../components/ui/Badge'
import { 
  TrendingUp, PieChart, Calendar, AlertCircle, 
  DollarSign, BarChart3, Clock, Zap, Shield, 
  Target, Lightbulb, XCircle
} from 'lucide-react'

// Calcula la próxima fecha de cobro según el ciclo
function getNextBillingDate(billingDate, cycle) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const start = new Date(billingDate + 'T00:00:00')
  let next = new Date(start)
  
  while (next <= today) {
    switch (cycle) {
      case 'weekly': next.setDate(next.getDate() + 7); break
      case 'monthly': next.setMonth(next.getMonth() + 1); break
      case 'biannual': next.setMonth(next.getMonth() + 6); break
      case 'annual': next.setFullYear(next.getFullYear() + 1); break
      default: next.setMonth(next.getMonth() + 1)
    }
  }
  return next
}

// Días restantes
function daysFromNow(date) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.ceil((date - today) / (1000 * 60 * 60 * 24))
}

// Componente KPI reutilizable con el mismo estilo que el Dashboard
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
        {Icon && (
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
        )}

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

export default function Analytics() {
  const { subscriptions = [], currency } = useStore()
  const [period, setPeriod] = useState('30')
  
  const active = subscriptions.filter(s => s.status === 'active')
  const totalMonthlySpend = active.reduce(
    (sum, s) => sum + s.price * CYCLE_TO_MONTHLY[s.cycle], 
    0
  )

  // Gasto por categoría (mensual)
  const cats = {}
  active.forEach(s => {
    const cat = s.category || 'Otros'
    cats[cat] = (cats[cat] || 0) + s.price * CYCLE_TO_MONTHLY[s.cycle]
  })
  const sortedCats = Object.entries(cats).sort((a, b) => b[1] - a[1])
  const maxCat = sortedCats[0]?.[1] || 1
  const topCategory = sortedCats[0]?.[0] || null
  const topCategoryMonthly = sortedCats[0]?.[1] || 0
  const topCategoryYearly = topCategoryMonthly * 12

  // Servicio más caro de la categoría top
  const topServiceInTopCategory = useMemo(() => {
    if (!topCategory) return null
    const servicesInCategory = active.filter(s => (s.category || 'Otros') === topCategory)
    if (servicesInCategory.length === 0) return null
    
    const withAnnualCost = servicesInCategory.map(s => ({
      ...s,
      annualCost: s.price * (CYCLE_TO_MONTHLY[s.cycle] * 12)
    }))
    
    const mostExpensive = withAnnualCost.sort((a, b) => b.annualCost - a.annualCost)[0]
    return mostExpensive
  }, [active, topCategory])

  // Ahorro potencial
  const potentialSavings = useMemo(() => {
    const mostExpensiveService = active.map(s => ({
      ...s,
      annualCost: s.price * (CYCLE_TO_MONTHLY[s.cycle] * 12)
    })).sort((a, b) => b.annualCost - a.annualCost)[0]
    
    const cancelExpensive = mostExpensiveService?.annualCost || 0
    const optimizeTopCategory = topCategoryYearly * 0.25
    
    const weeklyServices = active.filter(s => s.cycle === 'weekly')
    const weeklySavings = weeklyServices.reduce((sum, s) => {
      const monthlyEquivalent = s.price * 4.33
      const currentMonthly = s.price * CYCLE_TO_MONTHLY[s.cycle]
      return sum + (currentMonthly - monthlyEquivalent) * 12
    }, 0)
    
    return {
      cancelMostExpensive: {
        name: mostExpensiveService?.name || 'N/A',
        amount: cancelExpensive,
        description: `Cancelando "${mostExpensiveService?.name || 'el servicio más caro'}"`
      },
      optimizeTopCategory: {
        amount: optimizeTopCategory,
        description: `Reduciendo gastos en "${topCategory || 'tu categoría principal'}" en un 25%`
      },
      convertWeeklyToMonthly: {
        amount: Math.max(0, weeklySavings),
        description: `Cambiando ${weeklyServices.length} servicio(s) semanal(es) a mensual`
      }
    }
  }, [active, topCategory, topCategoryYearly])

  // Distribución de ciclos
  const cycles = {}
  active.forEach(s => {
    cycles[s.cycle] = (cycles[s.cycle] || 0) + 1
  })
  const totalActive = active.length || 1

  // Próximos cobros
  const upcoming = useMemo(() => {
    return active
      .map(s => {
        const nextDate = getNextBillingDate(s.billingDate, s.cycle)
        return {
          ...s,
          nextDate,
          daysLeft: daysFromNow(nextDate),
        }
      })
      .sort((a, b) => a.daysLeft - b.daysLeft)
  }, [active])

  // Total en período seleccionado
  const periodTotal = useMemo(() => {
    const daysLimit = parseInt(period)
    return upcoming
      .filter(s => s.daysLeft <= daysLimit)
      .reduce((sum, s) => sum + s.price, 0)
  }, [upcoming, period])

  // Consejos personalizados
  const tips = useMemo(() => {
    const tipsList = []
    
    if (totalMonthlySpend > 800) {
      tipsList.push({
        icon: <AlertCircle size={14} />,
        text: `Gastas ${formatCurrency(totalMonthlySpend, currency)} al mes en suscripciones. Revisa si todas son necesarias.`,
        color: '#f59e0b'
      })
    }
    
    if (potentialSavings.cancelMostExpensive.amount > 0) {
      tipsList.push({
        icon: <XCircle size={14} />,
        text: `Cancelando "${potentialSavings.cancelMostExpensive.name}" ahorrarías ${formatCurrency(potentialSavings.cancelMostExpensive.amount, currency)} al año.`,
        color: '#ef4444'
      })
    }
    
    const weeklyCount = cycles.weekly || 0
    if (weeklyCount > 0 && potentialSavings.convertWeeklyToMonthly.amount > 0) {
      tipsList.push({
        icon: <Zap size={14} />,
        text: `Tus ${weeklyCount} suscripción(es) semanal(es) te cuestan ${formatCurrency(potentialSavings.convertWeeklyToMonthly.amount, currency)}/año extra. ¡Cambia a plan mensual!`,
        color: '#6366f1'
      })
    }
    
    if (topCategory && topCategoryMonthly > 200) {
      tipsList.push({
        icon: <Target size={14} />,
        text: `Tu categoría "${topCategory}" cuesta ${formatCurrency(topCategoryMonthly, currency)}/mes. Podrías ahorrar ${formatCurrency(topCategoryYearly * 0.25, currency)}/año reduciendo un 25%.`,
        color: '#10b981'
      })
    }
    
    if (tipsList.length === 0) {
      tipsList.push({
        icon: <Shield size={14} />,
        text: '¡Bien administrado! Tus suscripciones están bajo control.',
        color: '#10b981'
      })
    }
    
    return tipsList
  }, [totalMonthlySpend, potentialSavings, cycles, topCategory, topCategoryMonthly, topCategoryYearly, currency])

  return (
    <div className="analytics-page" style={{ padding: '1.5rem', width: '100%', maxWidth: '100%', overflowX: 'hidden' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-text)', marginBottom: '0.25rem' }}>
          Análisis financiero
        </h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
          Visualiza tus patrones de gasto y descubre oportunidades de ahorro
        </p>
      </div>

      {/* ✅ 3 KPIs horizontales - Mismo estilo que el Dashboard */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
          width: '100%',
        }}
      >
        <KPI
          label="Gasto mensual"
          value={formatCurrency(totalMonthlySpend, currency)}
          sub={`${formatCurrency(totalMonthlySpend * 12, currency)}/año`}
          icon={DollarSign}
          tone="accent"
        />

        <KPI
          label="Suscripciones activas"
          value={totalActive}
          sub={`${subscriptions.length} totales`}
          icon={Calendar}
        />

        <KPI
          label={`Próximos ${period} días`}
          value={formatCurrency(periodTotal, currency)}
          sub="Cobros programados"
          icon={Clock}
        />
      </div>

      {/* Sección de Ahorro Potencial */}
      <div style={{ ...card, marginBottom: '1.5rem', background: 'linear-gradient(135deg, color-mix(in oklch, #10b981 8%, var(--color-surface)) 0%, var(--color-surface) 100%)', border: '1px solid color-mix(in oklch, #10b981 20%, transparent)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Lightbulb size={18} style={{ color: '#10b981' }} />
          <h3 style={{ ...cardTitle, marginBottom: 0, color: '#10b981' }}>Oportunidades de ahorro</h3>
        </div>
        
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', 
          gap: '1rem' 
        }}>
          {potentialSavings.cancelMostExpensive.amount > 0 && (
            <div style={{ padding: '0.75rem', background: 'color-mix(in oklch, #ef4444 10%, transparent)', borderRadius: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <XCircle size={14} style={{ color: '#ef4444' }} />
                <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#ef4444', textTransform: 'uppercase' }}>Cancelar servicio caro</span>
              </div>
              <p style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text)' }}>
                {formatCurrency(potentialSavings.cancelMostExpensive.amount, currency)}
              </p>
              <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                Cancelando "{potentialSavings.cancelMostExpensive.name.length > 25 ? potentialSavings.cancelMostExpensive.name.substring(0, 25) + '...' : potentialSavings.cancelMostExpensive.name}"
              </p>
            </div>
          )}

          {potentialSavings.optimizeTopCategory.amount > 0 && (
            <div style={{ padding: '0.75rem', background: 'color-mix(in oklch, #f59e0b 10%, transparent)', borderRadius: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Target size={14} style={{ color: '#f59e0b' }} />
                <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#f59e0b', textTransform: 'uppercase' }}>Optimizar categoría</span>
              </div>
              <p style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text)' }}>
                {formatCurrency(potentialSavings.optimizeTopCategory.amount, currency)}
              </p>
              <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                Reduciendo 25% en "{topCategory?.length > 25 ? topCategory.substring(0, 25) + '...' : topCategory || 'tu categoría'}"
              </p>
            </div>
          )}

          {potentialSavings.convertWeeklyToMonthly.amount > 0 && (
            <div style={{ padding: '0.75rem', background: 'color-mix(in oklch, #6366f1 10%, transparent)', borderRadius: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Zap size={14} style={{ color: '#6366f1' }} />
                <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#6366f1', textTransform: 'uppercase' }}>Convertir a mensual</span>
              </div>
              <p style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text)' }}>
                {formatCurrency(potentialSavings.convertWeeklyToMonthly.amount, currency)}
              </p>
              <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                Cambiando servicios semanales a mensuales
              </p>
            </div>
          )}
        </div>
        
        <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginTop: '0.75rem', textAlign: 'center' }}>
          💡 Estimaciones basadas en tu uso actual. Los ahorros reales pueden variar.
        </p>
      </div>

      {/* Grid principal - 2 columnas en desktop, 1 en móvil */}
      <div
        className="analytics-top-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.25rem',
          marginBottom: '1.5rem',
        }}
      >
        {/* Gasto por categoría */}
        <div style={card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <PieChart size={16} style={{ color: 'var(--color-primary)' }} />
            <h3 style={cardTitle}>Gasto por categoría</h3>
          </div>

          {!sortedCats.length ? (
            <p style={empty}>Sin datos</p>
          ) : (
            sortedCats.map(([cat, val], i) => (
              <div key={cat} style={{ marginBottom: '0.875rem' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    marginBottom: '0.375rem',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.8125rem',
                      color: 'var(--color-text)',
                      minWidth: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: '140px',
                    }}
                  >
                    {cat}
                  </span>

                  <span
                    style={{
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      color: 'var(--color-text)',
                      fontVariantNumeric: 'tabular-nums',
                      flexShrink: 0,
                    }}
                  >
                    {formatCurrency(val, currency)}
                    <span
                      style={{
                        fontSize: '0.7rem',
                        color: 'var(--color-text-muted)',
                        fontWeight: 400,
                      }}
                    >
                      /mes
                    </span>
                  </span>
                </div>

                <div
                  style={{
                    height: 6,
                    background: 'var(--color-surface-offset)',
                    borderRadius: 99,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      borderRadius: 99,
                      background: COLORS[i % COLORS.length],
                      width: `${((val / maxCat) * 100).toFixed(1)}%`,
                      transition: 'width 0.5s ease',
                    }}
                  />
                </div>
                
                <div style={{ marginTop: '0.25rem' }}>
                  <p style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>
                    {formatCurrency(val * 12, currency)}/año
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Distribución de ciclos */}
        <div style={card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <BarChart3 size={16} style={{ color: 'var(--color-primary)' }} />
            <h3 style={cardTitle}>Distribución de ciclos</h3>
          </div>

          {!Object.keys(cycles).length ? (
            <p style={empty}>Sin datos</p>
          ) : (
            Object.entries(cycles).map(([cycle, count], i) => (
              <div
                key={cycle}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  marginBottom: '0.875rem',
                  flexWrap: 'wrap',
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 99,
                    background: COLORS[i % COLORS.length],
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'white' }}>
                    {count}
                  </span>
                </div>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <p
                    style={{
                      fontSize: '0.875rem',
                      color: 'var(--color-text)',
                      fontWeight: 600,
                    }}
                  >
                    {CYCLE_LABEL[cycle]}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                    {((count / totalActive) * 100).toFixed(0)}% del total
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Próximos cobros */}
      <div style={{ ...card, padding: 0, overflow: 'hidden', marginBottom: '1.5rem' }}>
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-divider)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h3 style={{ ...cardTitle, marginBottom: '0.125rem' }}>Próximos cobros</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                {formatCurrency(periodTotal, currency)} en los próximos {period} días
              </p>
            </div>
            
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {['30', '60', '90'].map(d => (
                <button
                  key={d}
                  onClick={() => setPeriod(d)}
                  style={{
                    padding: '0.25rem 0.75rem',
                    borderRadius: '0.375rem',
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    background: period === d ? 'var(--color-primary)' : 'var(--color-surface-2)',
                    color: period === d ? 'white' : 'var(--color-text-muted)',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  {d} días
                </button>
              ))}
            </div>
          </div>
        </div>

        {!upcoming.length ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            Sin suscripciones activas
          </div>
        ) : (
          <div>
            {upcoming.map((s, i) => {
              const isUrgent = s.daysLeft <= 3
              const isSoon = s.daysLeft <= 7
              
              return (
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem 1.25rem',
                    borderBottom: i < upcoming.length - 1 ? '1px solid var(--color-divider)' : 'none',
                    gap: '1rem',
                    flexWrap: 'wrap',
                    background: isUrgent ? 'color-mix(in oklch, var(--color-error) 5%, transparent)' : 'transparent'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 99,
                        background: isUrgent ? 'var(--color-error)' : isSoon ? 'var(--color-warning)' : 'var(--color-primary)',
                        flexShrink: 0,
                        animation: isUrgent ? 'pulse 1.5s infinite' : 'none'
                      }}
                    />
                    <span
                      style={{
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        color: 'var(--color-text)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        maxWidth: '140px',
                      }}
                    >
                      {s.name}
                    </span>
                    {isUrgent && (
                      <Badge label="Urgente" color="#ef4444" style={{ fontSize: '0.6rem' }} />
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      {formatDate(s.nextDate.toISOString().split('T')[0])}
                    </span>
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: isUrgent ? 'var(--color-error)' : isSoon ? 'var(--color-warning)' : 'var(--color-text-muted)',
                      background: isUrgent ? 'color-mix(in oklch, var(--color-error) 12%, transparent)' : 
                                 isSoon ? 'color-mix(in oklch, var(--color-warning) 12%, transparent)' :
                                 'var(--color-surface-offset)',
                      padding: '0.125rem 0.5rem',
                      borderRadius: '0.25rem',
                    }}>
                      {s.daysLeft === 0 ? 'Hoy' : s.daysLeft === 1 ? 'Mañana' : `${s.daysLeft}d`}
                    </span>
                    <span style={{ 
                      fontSize: '0.8125rem', 
                      fontWeight: 600, 
                      color: 'var(--color-text)',
                      fontVariantNumeric: 'tabular-nums',
                    }}>
                      {formatCurrency(s.price, currency)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Consejos personalizados */}
      <div style={card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Lightbulb size={16} style={{ color: '#f59e0b' }} />
          <h3 style={{ ...cardTitle, marginBottom: 0 }}>Tips inteligentes</h3>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {tips.map((tip, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0', borderBottom: idx < tips.length - 1 ? '1px solid var(--color-divider)' : 'none' }}>
              <span style={{ color: tip.color }}>{tip.icon}</span>
              <span style={{ fontSize: '0.8125rem', color: 'var(--color-text)' }}>{tip.text}</span>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.2); }
        }
        
        @media (max-width: 768px) {
          .analytics-page {
            padding: 1rem !important;
          }
        }

        @media (max-width: 640px) {
          .analytics-page {
            padding: 0.75rem !important;
          }
        }
      `}</style>
    </div>
  )
}

const card = {
  background: 'var(--color-surface)',
  border: '1px solid color-mix(in oklch, var(--color-text) 8%, transparent)',
  borderRadius: '0.75rem',
  padding: '1.25rem',
}

const cardTitle = {
  fontSize: '0.8125rem',
  fontWeight: 700,
  color: 'var(--color-text-muted)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  margin: 0,
}

const empty = {
  color: 'var(--color-text-muted)',
  fontSize: '0.8125rem',
}