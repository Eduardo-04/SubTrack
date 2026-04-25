import { useState, useMemo } from 'react'
import { useStore } from '../store/useStore'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import SubForm from '../components/subscriptions/SubForm'

const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const DAYS = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb']
const DAYS_MOBILE = ['D','L','M','M','J','V','S']

export default function Calendar() {
  const { subscriptions, categories, addSubscription, updateSubscription } = useStore()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [selectedSub, setSelectedSub] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const changeMonth = (d) => {
    let m = month + d
    let y = year
    if (m > 11) { m = 0; y++ }
    if (m < 0) { m = 11; y-- }
    setMonth(m)
    setYear(y)
  }

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const dayMap = useMemo(() => {
    const map = {}

    subscriptions
      .filter((s) => s.status === 'active' && s.billingDate)
      .forEach((s) => {
        const occurrences = getOccurrencesInMonth(s.billingDate, s.cycle, year, month)

        occurrences.forEach((day) => {
          if (!map[day]) map[day] = []
          map[day].push(s)
        })
      })

    return map
  }, [subscriptions, year, month])

  const monthList = useMemo(() => {
    const rows = []

    Object.entries(dayMap).forEach(([day, subs]) => {
      subs.forEach((sub) => {
        rows.push({
          ...sub,
          occurrenceDay: Number(day),
        })
      })
    })

    return rows.sort((a, b) => a.occurrenceDay - b.occurrenceDay).slice(0, 12)
  }, [dayMap])

  const handleSubClick = (sub) => {
    setSelectedSub(sub)
    setShowForm(true)
  }

  const handleSave = async (data) => {
    try {
      if (selectedSub?.id) {
        await updateSubscription({ ...data, id: selectedSub.id })
      } else {
        await addSubscription(data)
      }

      setShowForm(false)
      setSelectedSub(null)
    } catch (error) {
      console.error('Error guardando desde calendario:', error)
    }
  }

  return (
    <div className="calendar-page" style={{ padding: '1.5rem' }}>
      <div
        className="calendar-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          marginBottom: '1.25rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            minWidth: 0,
          }}
        >
          <button onClick={() => changeMonth(-1)} style={btnStyle} aria-label="Mes anterior">
            <ChevronLeft size={16} />
          </button>

          <h2
            style={{
              fontSize: '1rem',
              fontWeight: 700,
              color: 'var(--color-text)',
              minWidth: 160,
              textAlign: 'center',
              margin: 0,
            }}
          >
            {MONTHS[month]} {year}
          </h2>

          <button onClick={() => changeMonth(1)} style={btnStyle} aria-label="Mes siguiente">
            <ChevronRight size={16} />
          </button>
        </div>

        <button
          onClick={() => {
            setMonth(now.getMonth())
            setYear(now.getFullYear())
          }}
          style={{ ...btnStyle, fontSize: '0.8125rem', padding: '0.375rem 0.75rem', whiteSpace: 'nowrap' }}
        >
          Hoy
        </button>
      </div>

      <div className="calendar-labels desktop-days" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.25rem', marginBottom: '0.5rem' }}>
        {DAYS.map((d) => (
          <div
            key={d}
            style={{
              textAlign: 'center',
              fontSize: '0.7rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--color-text-muted)',
              padding: '0.25rem',
            }}
          >
            {d}
          </div>
        ))}
      </div>

      <div className="calendar-labels mobile-days" style={{ display: 'none', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.25rem', marginBottom: '0.5rem' }}>
        {DAYS_MOBILE.map((d, i) => (
          <div
            key={d + i}
            style={{
              textAlign: 'center',
              fontSize: '0.7rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--color-text-muted)',
              padding: '0.25rem',
            }}
          >
            {d}
          </div>
        ))}
      </div>

      <div className="calendar-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.25rem' }}>
        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={'e' + i} className="calendar-empty-cell" />
        ))}

        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
          const isToday =
            now.getDate() === d &&
            now.getMonth() === month &&
            now.getFullYear() === year

          const subs = dayMap[d] || []

          return (
            <div
              key={d}
              className="calendar-day"
              style={{
                minHeight: 88,
                background: 'var(--color-surface)',
                border: `1px solid ${isToday ? 'var(--color-primary)' : 'var(--color-divider)'}`,
                borderRadius: '0.5rem',
                padding: '0.375rem',
                boxShadow: isToday ? '0 0 0 1px var(--color-primary)' : 'none',
                position: 'relative',
                overflow: 'hidden',
                transition: 'border-color 0.2s ease',
                cursor: subs.length > 0 ? 'pointer' : 'default',
                minWidth: 0,
              }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: isToday ? 700 : 500,
                  color: isToday ? 'var(--color-primary)' : 'var(--color-text-muted)',
                  marginBottom: '0.25rem',
                }}
              >
                {d}
              </div>

              {subs.slice(0, 3).map((s) => (
                <div
                  key={s.id}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleSubClick(s)
                  }}
                  title={`${s.name} • $${s.price} • Click para editar`}
                  className="calendar-chip"
                  style={{
                    fontSize: '0.65rem',
                    fontWeight: 600,
                    color: 'white',
                    background: s.color,
                    borderRadius: 3,
                    padding: '1px 4px',
                    marginBottom: 2,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    cursor: 'pointer',
                    transition: 'opacity 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.opacity = '0.8'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.opacity = '1'
                  }}
                >
                  {s.name} {s.price ? `• $${s.price}` : ''}
                </div>
              ))}

              {subs.length > 3 && (
                <div
                  style={{
                    fontSize: '0.6rem',
                    color: 'var(--color-text-muted)',
                    padding: '1px 4px',
                    fontStyle: 'italic',
                  }}
                >
                  +{subs.length - 3} más
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="calendar-mobile-list" style={{ display: 'none', marginTop: '1.25rem' }}>
        <h3
          style={{
            fontSize: '0.875rem',
            fontWeight: 700,
            color: 'var(--color-text)',
            marginBottom: '0.875rem',
          }}
        >
          Cobros del mes
        </h3>

        {!monthList.length ? (
          <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
            No hay cobros este mes.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {monthList.map((s, i) => (
              <button
                key={`${s.id}-${s.occurrenceDay}-${i}`}
                onClick={() => handleSubClick(s)}
                style={{
                  width: '100%',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-divider)',
                  borderRadius: '0.75rem',
                  padding: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 999,
                    background: s.color,
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      color: 'var(--color-text)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {s.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                    Día {s.occurrenceDay}
                  </div>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', flexShrink: 0 }}>
                  Editar
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
          onClick={() => {
            setShowForm(false)
            setSelectedSub(null)
          }}
        >
          <div
            style={{
              background: 'var(--color-surface)',
              borderRadius: '0.75rem',
              padding: '1.5rem',
              maxWidth: '500px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
              border: '1px solid var(--color-border)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              style={{
                fontSize: '1.1rem',
                fontWeight: 700,
                color: 'var(--color-text)',
                marginBottom: '1.25rem',
              }}
            >
              {selectedSub ? 'Editar suscripción' : 'Nueva suscripción'}
            </h3>

            <SubForm
              initial={selectedSub}
              categories={categories}
              onSave={handleSave}
              onCancel={() => {
                setShowForm(false)
                setSelectedSub(null)
              }}
            />
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .calendar-page {
            padding: 1rem !important;
          }

          .calendar-header {
            align-items: stretch !important;
            flex-direction: column !important;
          }

          .calendar-header > div:first-child {
            justify-content: space-between;
          }

          .calendar-header h2 {
            min-width: 0 !important;
            flex: 1;
            font-size: 0.95rem !important;
          }

          .calendar-day {
            min-height: 72px !important;
          }

          .calendar-chip {
            font-size: 0.6rem !important;
            padding: 1px 3px !important;
          }
        }

        @media (max-width: 640px) {
          .desktop-days {
            display: none !important;
          }

          .mobile-days {
            display: grid !important;
          }

          .calendar-day {
            min-height: 64px !important;
            padding: 0.25rem !important;
          }

          .calendar-day .calendar-chip:nth-of-type(n+3) {
            display: none !important;
          }

          .calendar-mobile-list {
            display: block !important;
          }
        }
      `}</style>
    </div>
  )
}

const btnStyle = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: '0.5rem',
  color: 'var(--color-text-muted)',
  cursor: 'pointer',
  padding: '0.375rem',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'all 0.2s ease',
}

function getOccurrencesInMonth(billingDate, cycle, targetYear, targetMonth) {
  const occurrences = []
  const startDate = new Date(billingDate + 'T00:00:00')
  const targetMonthStart = new Date(targetYear, targetMonth, 1)
  const targetMonthEnd = new Date(targetYear, targetMonth + 1, 0)

  let currentDate = new Date(startDate)

  while (currentDate > targetMonthEnd) {
    currentDate = subtractCycle(currentDate, cycle)
  }

  while (currentDate <= targetMonthEnd) {
    if (currentDate >= targetMonthStart) {
      const day = currentDate.getDate()
      const monthCheck = new Date(targetYear, targetMonth, day)
      if (monthCheck.getMonth() === targetMonth && monthCheck.getDate() === day) {
        occurrences.push(day)
      }
    }
    currentDate = addCycle(new Date(currentDate), cycle)
  }

  return occurrences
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

function subtractCycle(date, cycle) {
  const newDate = new Date(date)
  const currentDay = newDate.getDate()

  switch (cycle) {
    case 'weekly':
      newDate.setDate(newDate.getDate() - 7)
      break
    case 'monthly':
      newDate.setMonth(newDate.getMonth() - 1)
      if (newDate.getDate() !== currentDay) newDate.setDate(0)
      break
    case 'biannual':
      newDate.setMonth(newDate.getMonth() - 6)
      if (newDate.getDate() !== currentDay) newDate.setDate(0)
      break
    case 'annual':
      newDate.setFullYear(newDate.getFullYear() - 1)
      break
    default:
      break
  }

  return newDate
}