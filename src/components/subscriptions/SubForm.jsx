import { useState, useEffect } from 'react'
import { COLORS, CYCLE_LABEL } from '../../lib/utils'
import Button from '../ui/Button'

const EMPTY = { 
  name: '', 
  price: '', 
  cycle: 'monthly', 
  category: '', 
  billingDate: '', 
  status: 'active', 
  notes: '', 
  color: COLORS[0] 
}

export default function SubForm({ initial, categories = [], onSave, onCancel }) {
  const today = new Date().toISOString().split('T')[0]
  const [form, setForm] = useState({ ...EMPTY, billingDate: today, ...initial })

  useEffect(() => {
    // ✅ IMPORTANTE: Cuando hay initial (edición), NO sobrescribas la billingDate con today
    if (initial) {
      setForm({ ...EMPTY, ...initial })
    } else {
      setForm({ ...EMPTY, billingDate: today, ...initial })
    }
  }, [initial])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = (e) => {
    e.preventDefault()
    const data = { 
      ...form, 
      price: parseFloat(form.price) || 0,
      category: form.category || categories[0] || 'Otros'
    }
    onSave(data)
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
      <div>
        <label style={lbl}>Nombre del servicio *</label>
        <input 
          style={inp} 
          value={form.name} 
          onChange={e => set('name', e.target.value)} 
          placeholder="Netflix, Spotify..." 
          required 
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <div>
          <label style={lbl}>Precio *</label>
          <input 
            style={inp} 
            type="number" 
            step="0.01" 
            min="0" 
            value={form.price} 
            onChange={e => set('price', e.target.value)} 
            placeholder="0.00" 
            required 
          />
        </div>
        <div>
          <label style={lbl}>Ciclo</label>
          <select style={inp} value={form.cycle} onChange={e => set('cycle', e.target.value)}>
            {Object.entries(CYCLE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
        <div>
          <label style={lbl}>Categoría</label>
          <select style={inp} value={form.category} onChange={e => set('category', e.target.value)}>
            <option value="">Seleccionar...</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label style={lbl}>Fecha de cobro *</label>
          <input 
            style={inp} 
            type="date" 
            value={form.billingDate} 
            onChange={e => set('billingDate', e.target.value)} 
            required
          />
        </div>
      </div>

      <div>
        <label style={lbl}>Estado</label>
        <select style={inp} value={form.status} onChange={e => set('status', e.target.value)}>
          <option value="active">Activa</option>
          <option value="paused">Pausada</option>
          <option value="cancelled">Cancelada</option>
        </select>
      </div>

      <div>
        <label style={lbl}>Notas</label>
        <textarea 
          style={{ ...inp, resize: 'vertical' }} 
          rows={2} 
          value={form.notes} 
          onChange={e => set('notes', e.target.value)} 
          placeholder="Plan familiar, compartida con..." 
        />
      </div>

      <div>
        <label style={lbl}>Color</label>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.375rem' }}>
          {COLORS.map(c => (
            <button 
              key={c} 
              type="button" 
              onClick={() => set('color', c)} 
              aria-label={`Color ${c}`} 
              style={{
                width: 24, 
                height: 24, 
                borderRadius: '99px', 
                background: c, 
                cursor: 'pointer',
                border: form.color === c ? '2px solid white' : '2px solid transparent',
                outline: form.color === c ? `2px solid ${c}` : 'none',
                outlineOffset: 1,
                transition: 'transform 0.2s ease',
              }}
              onMouseEnter={(e) => e.target.style.transform = 'scale(1.2)'}
              onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            />
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.625rem', justifyContent: 'flex-end', paddingTop: '0.25rem' }}>
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" variant="primary">{initial?.id ? 'Actualizar' : 'Guardar'}</Button>
      </div>
    </form>
  )
}

const lbl = { 
  fontSize: '0.7rem', 
  fontWeight: 700, 
  textTransform: 'uppercase', 
  letterSpacing: '0.05em', 
  color: 'var(--color-text-muted)', 
  display: 'block', 
  marginBottom: '0.375rem' 
}

const inp = { 
  width: '100%', 
  padding: '0.5rem 0.75rem', 
  background: 'var(--color-surface-2, #201f1d)', 
  border: '1px solid var(--color-border)', 
  borderRadius: '0.5rem', 
  color: 'var(--color-text)', 
  fontSize: '0.875rem', 
  outline: 'none', 
  fontFamily: 'inherit',
  transition: 'border-color 0.2s ease',
}