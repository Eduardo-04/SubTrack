// --- CONSTANTES DE CONFIGURACIÓN ---

export const CYCLE_TO_MONTHLY = {
  weekly: 52 / 12,
  monthly: 1,
  biannual: 1 / 6,
  annual: 1 / 12,
}

export const CYCLE_LABEL = {
  weekly: 'Semanal',
  monthly: 'Mensual',
  biannual: 'Semestral',
  annual: 'Anual',
}

export const STATUS_CONFIG = {
  active: { label: 'Activa', color: 'var(--color-success)' },
  paused: { label: 'Pausada', color: 'var(--color-warning)' },
  cancelled: { label: 'Cancelada', color: 'var(--color-error)' },
}

export const COLORS = [
  '#4f98a3', '#6daa45', '#e8af34', '#dd6974', '#fdab43',
  '#a86fdf', '#5591c7', '#d163a7', '#bb653b', '#6b6b6b',
]

// --- FORMATEADORES ---

export function formatCurrency(n, currency = 'MXN') {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(n)
}

export function formatDate(d) {
  if (!d) return '—'
  // El T00:00:00 es vital para evitar desfases por zona horaria local
  return new Date(d + 'T00:00:00').toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// --- LÓGICA DE TIEMPO Y FECHAS ---

export function daysUntil(dateStr) {
  if (!dateStr) return null
  const target = new Date(dateStr + 'T00:00:00')
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const diffTime = target - today
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}

/**
 * Calcula la siguiente fecha de cobro ajustando por ciclos y fines de mes.
 * Ej: 31 de Enero + 1 mes = 28/29 de Febrero.
 */
export function nextBillingDate(billingDate, cycle) {
  if (!billingDate) return null

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  let nextDate = new Date(billingDate + 'T00:00:00')

  // Si la fecha ya pasó o es hoy, calculamos la siguiente ocurrencia
  while (nextDate <= today) {
    const currentDay = nextDate.getDate()
    
    switch (cycle) {
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7)
        break
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1)
        break
      case 'biannual':
        nextDate.setMonth(nextDate.getMonth() + 6)
        break
      case 'annual':
        nextDate.setFullYear(nextDate.getFullYear() + 1)
        break
      default:
        nextDate.setMonth(nextDate.getMonth() + 1)
    }

    // FIX: Ajuste de desbordamiento de día (Enero 31 -> Febrero 28)
    // Si al sumar el mes, el día resultante es menor al original, 
    // significa que el mes destino tiene menos días.
    const expectedMonth = nextDate.getMonth()
    if (nextDate.getDate() < currentDay && cycle !== 'weekly') {
        nextDate.setDate(0) // Setea al último día del mes anterior
    }
  }

  return nextDate.toISOString().split('T')[0]
}

// --- NOTIFICACIONES ---

export function getUpcomingNotifications(subs) {
  if (!subs) return []
  return subs.filter((s) => {
    if (s.status !== 'active' || !s.billingDate) return false
    const days = daysUntil(s.billingDate)
    // Alerta si vence hoy (0) o mañana (1)
    return days !== null && days >= 0 && days <= 1
  })
}