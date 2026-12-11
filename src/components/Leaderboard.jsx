import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { levelFor } from '../lib/progress.js'
import { fmt } from './ui.jsx'

// Ranking público: solo alias y puntos ganados (sin datos personales).
export default function Leaderboard({ me, version }) {
  const [rows, setRows] = useState(null)
  useEffect(() => {
    supabase.rpc('leaderboard', { p_limit: 10 }).then(({ data }) => setRows(data || []))
  }, [version])
  if (!rows) return <p className="muted">Cargando ranking…</p>
  if (!rows.length) return <p className="muted">Aún no hay piratas en el ranking. ¡Sé el primero!</p>
  return (
    <ol className="ranking">
      {rows.map((r, i) => (
        <li key={r.alias} className={r.alias === me ? 'me' : ''}>
          <span className="pos">{i + 1}</span>
          <div><strong>{r.alias}</strong><small>{levelFor(r.points).name} · {r.findings} hallazgos</small></div>
          <b>{fmt(r.points)}</b>
        </li>
      ))}
    </ol>
  )
}
