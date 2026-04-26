// ── Shared UI Components ──────────────────────────────────────────────────────

export const Btn = ({ children, onClick, variant = 'outline', style = {}, disabled = false, type = 'button', ...p }) => {
  const base = {
    padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 500,
    transition: 'all .15s', border: '1.5px solid var(--accent)', background: 'transparent',
    color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: 6,
    opacity: disabled ? 0.5 : 1, cursor: disabled ? 'not-allowed' : 'pointer', ...style,
  }
  const variants = {
    solid: { background: 'var(--accent)', color: '#fff', border: '1.5px solid var(--accent)' },
    ghost: { border: 'none', background: 'transparent' },
    danger: { background: 'var(--red)', color: '#fff', border: '1.5px solid var(--red)' },
    success: { background: 'var(--green)', color: '#fff', border: '1.5px solid var(--green)' },
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={{ ...base, ...(variants[variant] || {}) }} {...p}>
      {children}
    </button>
  )
}

export const Badge = ({ children, color = '#2d6a4f' }) => (
  <span style={{ background: color + '18', color, fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20 }}>
    {children}
  </span>
)

export const Modal = ({ open, onClose, title, children, maxWidth = 460 }) => {
  if (!open) return null
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 14, padding: 24, width: '100%', maxWidth, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontSize: 17, fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: 'var(--muted)', lineHeight: 1 }}>×</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export const Input = ({ label, error, ...p }) => (
  <div style={{ marginBottom: 12 }}>
    {label && <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>{label}</label>}
    <input style={{ width: '100%', padding: '9px 12px', border: `1.5px solid ${error ? 'var(--red)' : 'var(--border)'}`, borderRadius: 8, fontSize: 14, outline: 'none', background: '#fff', transition: 'border-color .15s' }} {...p} />
    {error && <div style={{ fontSize: 11, color: 'var(--red)', marginTop: 3 }}>{error}</div>}
  </div>
)

export const Select = ({ label, children, ...p }) => (
  <div style={{ marginBottom: 12 }}>
    {label && <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>{label}</label>}
    <select style={{ width: '100%', padding: '9px 12px', border: '1.5px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none', background: '#fff' }} {...p}>
      {children}
    </select>
  </div>
)

export const Card = ({ children, style = {} }) => (
  <div style={{ background: '#fff', border: '1.5px solid var(--border)', borderRadius: 'var(--radius)', ...style }}>
    {children}
  </div>
)

export const Spinner = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
    <div style={{ width: 24, height: 24, border: '2px solid var(--border)', borderTop: '2px solid var(--accent)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
)

export const Alert = ({ type = 'success', children }) => (
  <div style={{ padding: '10px 14px', background: type === 'success' ? '#f0fff4' : '#fff5f5', border: `1.5px solid ${type === 'success' ? 'var(--green)' : 'var(--red)'}`, borderRadius: 8, fontSize: 13, color: type === 'success' ? 'var(--green)' : 'var(--red)', marginBottom: 12 }}>
    {children}
  </div>
)