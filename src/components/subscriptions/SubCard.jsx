import { CreditCard } from 'lucide-react'
import { CYCLE_TO_MONTHLY, CYCLE_LABEL, STATUS_CONFIG, formatCurrency } from '../../lib/utils'
import Badge from '../ui/Badge'

export default function SubCard({ sub, currency, onClick }) {
  const statusCfg = STATUS_CONFIG[sub.status] || STATUS_CONFIG.active
  const monthly = sub.price * CYCLE_TO_MONTHLY[sub.cycle]

  return (
    <div
      onClick={onClick}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 12px oklch(0 0 0 / 0.3)'; e.currentTarget.style.borderColor = 'color-mix(in oklch, var(--color-primary) 30%, transparent)' }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'color-mix(in oklch, var(--color-text) 8%, transparent)' }}
      style={{
        background: 'var(--color-surface)',
        border: '1px solid color-mix(in oklch, var(--color-text) 8%, transparent)',
        borderRadius: '0.75rem', padding: '1rem', cursor: 'pointer',
        transition: 'box-shadow 180ms, border-color 180ms',
        display: 'flex', flexDirection: 'column', gap: '0.875rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: sub.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <CreditCard size={17} color="white" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub.name}</p>
          <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{sub.category || '—'}</p>
        </div>
        <Badge label={statusCfg.label} color={statusCfg.color} />
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', borderTop: '1px solid var(--color-divider)', paddingTop: '0.75rem' }}>
        <div>
          <p style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-text)', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(sub.price, currency)}</p>
          <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>{CYCLE_LABEL[sub.cycle]}</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>equiv. mensual</p>
          <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-text-muted)', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(monthly, currency)}</p>
        </div>
      </div>
    </div>
  )
}