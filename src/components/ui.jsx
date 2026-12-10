export function CamIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8h4l2-3h6l2 3h4v12H3z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </svg>
  )
}

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' }
export const Icons = {
  explore: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z" /><path d="M9 4v14M15 6v14" /></svg>,
  missions: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="0.5" /></svg>,
  treasure: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><path d="M3 10h18v10H3z" /><path d="M3 10a9 5 0 0 1 18 0" /><path d="M10 13h4v3h-4z" /></svg>,
  pirate: <svg width="22" height="22" viewBox="0 0 24 24" {...P}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>,
}

export function Bars({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r[1]))
  if (!rows.length) return <p className="muted">Aún sin datos.</p>
  return (
    <ul className="bars">
      {rows.map(([k, v]) => (
        <li key={k}>
          <span>{k}</span>
          <i style={{ width: `${(v / max) * 100}%` }} />
          <b>{v}</b>
        </li>
      ))}
    </ul>
  )
}

export function Empty({ title, text, action }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      <p>{text}</p>
      {action}
    </div>
  )
}

export function fmtDate(s) {
  return new Date(s).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
export const fmt = (n) => Number(n || 0).toLocaleString('es-CL')
