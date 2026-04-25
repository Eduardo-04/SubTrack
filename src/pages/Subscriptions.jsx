import { useState } from 'react'
import { useStore } from '../store/useStore'
import { CYCLE_TO_MONTHLY, STATUS_CONFIG, CYCLE_LABEL, formatCurrency, formatDate } from '../lib/utils'
import SubCard from '../components/subscriptions/SubCard'
import SubForm from '../components/subscriptions/SubForm'
import Modal from '../components/ui/Modal'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import { useToast } from '../components/ui/Toast'
import { CreditCard, Trash2, Pencil, Inbox } from 'lucide-react'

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

export default function Subscriptions() {
  const {
    subscriptions = [],
    categories = [],
    currency,
    addSubscription,
    updateSubscription,
    deleteSubscription,
  } = useStore()

  const toast = useToast()

  const [search, setSearch] = useState('')
  const [catFilter, setCat] = useState('')
  const [statusFilter, setStatus] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [detailOpen, setDetail] = useState(false)
  const [editing, setEditing] = useState(null)
  const [selectedId, setSelectedId] = useState(null)

  const filtered = subscriptions.filter((s) => {
    if (search && !s.name.toLowerCase().includes(search.toLowerCase())) return false
    if (catFilter && s.category !== catFilter) return false
    if (statusFilter && s.status !== statusFilter) return false
    return true
  })

  const selected = subscriptions.find((s) => s.id === selectedId)

  const openEdit = (sub) => {
    setEditing(sub)
    setDetail(false)
    setFormOpen(true)
  }

  const openDetail = (sub) => {
    setSelectedId(sub.id)
    setDetail(true)
  }

  const handleSave = async (data) => {
    try {
      if (data.id) {
        await updateSubscription(data)
        toast('✅ Suscripción actualizada')
      } else {
        await addSubscription(data)
        toast('✅ Suscripción añadida')
      }
      setFormOpen(false)
      setEditing(null)
    } catch (error) {
      console.error(error)
      toast('❌ No se pudo guardar')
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
      <div className="filters-row" style={{ display: 'flex', gap: '0.625rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <input
          style={inp}
          className="sub-filter-input"
          placeholder="Buscar..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          style={inp}
          className="sub-filter-select"
          value={catFilter}
          onChange={(e) => setCat(e.target.value)}
        >
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          style={inp}
          className="sub-filter-select"
          value={statusFilter}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">Todos los estados</option>
          <option value="active">Activa</option>
          <option value="paused">Pausada</option>
          <option value="cancelled">Cancelada</option>
        </select>
      </div>

      {!filtered.length ? (
        <div style={{ textAlign: 'center', padding: '4rem 1.5rem', color: 'var(--color-text-muted)' }}>
          <Inbox size={40} style={{ margin: '0 auto 1rem', display: 'block', color: 'var(--color-text-faint)' }} />
          <p style={{ fontSize: '0.875rem' }}>
            No hay suscripciones.{' '}
            <button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
              style={{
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
          </p>
        </div>
      ) : (
        <div className="sub-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px,100%), 1fr))', gap: '1rem' }}>
          {filtered.map((s) => (
            <SubCard
              key={s.id}
              sub={s}
              currency={currency}
              onClick={() => openDetail(s)}
            />
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar suscripción' : 'Nueva suscripción'}
      >
        <SubForm
          initial={editing}
          categories={categories}
          onSave={handleSave}
          onCancel={() => setFormOpen(false)}
        />
      </Modal>

      <Modal open={detailOpen && !!selected} onClose={() => setDetail(false)} title="Detalle">
        {selected && (
          <DetailView
            sub={selected}
            currency={currency}
            onEdit={() => openEdit(selected)}
            onDelete={() => handleDelete(selected.id)}
          />
        )}
      </Modal>

      <style>{`
        @media (max-width: 640px) {
          .subscriptions-page {
            padding: 1rem !important;
          }

          .filters-row {
            flex-direction: column;
            gap: 0.75rem !important;
          }

          .sub-filter-input,
          .sub-filter-select {
            max-width: none !important;
            width: 100% !important;
          }

          .sub-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  )
}

function DetailView({ sub, currency, onEdit, onDelete }) {
  const statusCfg = STATUS_CONFIG[sub.status] || STATUS_CONFIG.active
  const monthly = sub.price * CYCLE_TO_MONTHLY[sub.cycle]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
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
          }}
        >
          <CreditCard size={18} color="white" />
        </div>
        <div style={{ minWidth: 0 }}>
          <h3
            style={{
              fontSize: '1.125rem',
              fontWeight: 700,
              color: 'var(--color-text)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {sub.name}
          </h3>
          <Badge label={statusCfg.label} color={statusCfg.color} />
        </div>
      </div>

      <div className="detail-kpis" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
        {[
          { label: 'Precio', value: formatCurrency(sub.price, currency), sub: CYCLE_LABEL[sub.cycle] },
          { label: 'Mensual equiv.', value: formatCurrency(monthly, currency), sub: `${formatCurrency(monthly * 12, currency)}/año` },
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
            <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.25rem' }}>
              {x.label}
            </p>
            <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text)', fontVariantNumeric: 'tabular-nums', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {x.value}
            </p>
            <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{x.sub}</p>
          </div>
        ))}
      </div>

      {[
        ['Categoría', sub.category || '—'],
        ['Ciclo', CYCLE_LABEL[sub.cycle]],
        ['Próximo cobro', formatDate(sub.billingDate)],
        sub.notes && ['Notas', sub.notes],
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
            <span style={{ color: 'var(--color-text)', fontWeight: 500, textAlign: 'right', maxWidth: '60%', overflowWrap: 'anywhere' }}>
              {v}
            </span>
          </div>
        ))}

      <div className="detail-actions" style={{ display: 'flex', gap: '0.625rem', justifyContent: 'flex-end', marginTop: '1.25rem', flexWrap: 'wrap' }}>
        <Button variant="danger" onClick={onDelete}>
          <Trash2 size={14} /> Eliminar
        </Button>
        <Button variant="ghost" onClick={onEdit}>
          <Pencil size={14} /> Editar
        </Button>
      </div>

      <style>{`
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