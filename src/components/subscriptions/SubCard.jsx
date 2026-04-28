// components/subscriptions/SubCard.jsx
import { CreditCard, CheckCircle, Loader2, Sparkles, CheckCheck } from 'lucide-react'
import { formatCurrency, CYCLE_LABEL, STATUS_CONFIG } from '../../lib/utils'

export default function SubCard({ sub, currency, onClick, alreadyPaid, isConfirming, isSuccess, onConfirmPayment }) {
  const statusCfg = STATUS_CONFIG[sub.status] || STATUS_CONFIG.active

  return (
    <div
      onClick={onClick}
      style={{
        background: 'var(--color-surface)',
        border: `1px solid ${alreadyPaid ? '#10b981' : 'var(--color-divider)'}`,
        borderRadius: '1rem',
        padding: '1rem',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        position: 'relative',
        overflow: 'hidden',
        animation: isSuccess ? 'successPulse 0.5s ease-out' : 'none',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)'
        e.currentTarget.style.borderColor = 'var(--color-primary)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.borderColor = alreadyPaid ? '#10b981' : 'var(--color-divider)'
      }}
    >
      {/* Badge de "Pagado" en la esquina superior derecha */}
      {alreadyPaid && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            background: '#10b981',
            padding: '0.25rem 0.5rem',
            borderBottomLeftRadius: '0.5rem',
            fontSize: '0.65rem',
            fontWeight: 600,
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            zIndex: 5,
          }}
        >
          <CheckCheck size={10} />
          Pagado
        </div>
      )}

      {/* Contenido principal */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '0.75rem',
          paddingRight: alreadyPaid ? '60px' : '0', // Espacio para el badge
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: '0.75rem',
            background: sub.color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <CreditCard size={18} color="white" />
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <h3
            style={{
              fontSize: '0.9375rem',
              fontWeight: 700,
              color: 'var(--color-text)',
              margin: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {sub.name}
          </h3>
          <p
            style={{
              fontSize: '0.75rem',
              color: 'var(--color-text-muted)',
              margin: '0.2rem 0 0 0',
            }}
          >
            {CYCLE_LABEL[sub.cycle]}
          </p>
        </div>
      </div>

      {/* Estado y precio */}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          marginTop: '0.5rem',
          marginBottom: '0.5rem',
          paddingRight: alreadyPaid ? '60px' : '0',
        }}
      >
        <span
          style={{
            fontSize: '0.7rem',
            color: statusCfg.color || 'var(--color-text-muted)',
            textTransform: 'uppercase',
            fontWeight: 600,
          }}
        >
          {statusCfg.label}
        </span>
        <span
          style={{
            fontSize: '1.125rem',
            fontWeight: 800,
            color: 'var(--color-text)',
          }}
        >
          {formatCurrency(sub.price, currency)}
        </span>
      </div>

      {/* Botón de confirmar pago - Ahora en la parte inferior derecha */}
      {sub.status === 'active' && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onConfirmPayment?.(e)
            }}
            disabled={isConfirming || alreadyPaid}
            style={{
              background: alreadyPaid 
                ? '#6b7280' 
                : isSuccess 
                  ? '#10b981' 
                  : 'var(--color-primary)',
              border: 'none',
              borderRadius: '0.5rem',
              padding: '0.4rem 0.75rem',
              cursor: isConfirming || alreadyPaid ? 'not-allowed' : 'pointer',
              opacity: isConfirming || alreadyPaid ? 0.6 : 1,
              transition: 'all 0.2s ease',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              fontSize: '0.75rem',
              fontWeight: 500,
              color: 'white',
            }}
            title={alreadyPaid ? 'Ya fue pagado este mes' : 'Confirmar pago'}
          >
            {isConfirming ? (
              <>
                <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
                <span>Procesando...</span>
              </>
            ) : isSuccess ? (
              <>
                <Sparkles size={12} style={{ animation: 'sparkle 0.5s ease-out' }} />
                <span>¡Pagado!</span>
              </>
            ) : alreadyPaid ? (
              <>
                <CheckCheck size={12} />
                <span>Pagado este mes</span>
              </>
            ) : (
              <>
                <CheckCircle size={12} />
                <span>Pagar</span>
              </>
            )}
          </button>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes successPulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.02); background: color-mix(in oklch, #10b981 15%, var(--color-surface)); }
          100% { transform: scale(1); }
        }

        @keyframes sparkle {
          0% { transform: scale(0) rotate(0deg); opacity: 0; }
          50% { transform: scale(1.2) rotate(180deg); opacity: 1; }
          100% { transform: scale(1) rotate(360deg); opacity: 1; }
        }
      `}</style>
    </div>
  )
}