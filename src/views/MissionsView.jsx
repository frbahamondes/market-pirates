import { useEffect, useState } from 'react'
import { missionsApi, friendlyError } from '../lib/api.js'
import { fmt } from '../components/ui.jsx'
import Leaderboard from '../components/Leaderboard.jsx'

export default function MissionsView({ user, missions, tx, requireAuth, onCapture, onChanged, celebrate, version }) {
  const [progress, setProgress] = useState({})
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!user) return setProgress({})
    Promise.all(missions.map((m) => missionsApi.progress(m.id).then((p) => [m.id, p])))
      .then((rows) => setProgress(Object.fromEntries(rows)))
      .catch(console.error)
  }, [user, missions, version])

  const claimed = (id) => tx.some((t) => t.reason === 'mission' && t.mission_id === id)

  const claim = async (m) => {
    setErr(''); setBusy(m.id)
    try {
      await missionsApi.claim(m.id)
      await onChanged()
      celebrate(`Misión cumplida: ${m.title}`, m.reward)
    } catch (e) {
      setErr(friendlyError(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <p className="kicker">Missions</p>
        <h1>Desafíos de investigación</h1>
        <p className="lead">Cada hallazgo suma a tus misiones automáticamente. También puedes explorar libre.</p>
      </header>
      {err && <div className="alert">{err}</div>}
      <div className="missions">
        {missions.map((m) => {
          const p = Math.min(progress[m.id] || 0, m.target)
          const done = p >= m.target
          const got = claimed(m.id)
          return (
            <article key={m.id} className={`mission ${got ? 'got' : done ? 'done' : ''}`}>
              <div className="mission-top">
                <h3>{m.title}</h3>
                <span className="reward-chip">+{fmt(m.reward)} pts</span>
              </div>
              <p className="objective">{m.objective}</p>
              <p className="muted">{m.description}</p>
              <div className="progress"><i style={{ width: `${(p / m.target) * 100}%` }} /></div>
              <div className="mission-foot">
                <span>{user ? `${p} / ${m.target}` : `0 / ${m.target}`}</span>
                {!user ? <button className="btn btn-primary btn-small" onClick={() => requireAuth('Entra para participar en misiones.')}>Participar</button>
                  : got ? <span className="ok-text">✓ Recompensa cobrada</span>
                  : done ? <button className="btn btn-primary btn-small" disabled={busy === m.id} onClick={() => claim(m)}>{busy === m.id ? 'Cobrando…' : 'Cobrar recompensa'}</button>
                  : <button className="btn btn-small" onClick={onCapture}>Capturar</button>}
              </div>
            </article>
          )
        })}
        <article className="mission free">
          <h3>Exploración libre</h3>
          <p className="muted">Registra cualquier hallazgo, sin misión. Siempre suma puntos.</p>
          <button className="btn btn-small" onClick={onCapture}>Capturar hallazgo</button>
        </article>
      </div>
      <section className="block">
        <h2>Ranking de piratas</h2>
        <Leaderboard version={version} />
      </section>
    </div>
  )
}
