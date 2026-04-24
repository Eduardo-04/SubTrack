export default function Badge({ label, color }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '0.125rem 0.5rem', borderRadius: '99px',
      fontSize: '0.65rem', fontWeight: 700,
      textTransform: 'uppercase', letterSpacing: '0.04em',
      background: `color-mix(in oklch, ${color} 15%, transparent)`,
      color,
    }}>
      {label}
    </span>
  )
}