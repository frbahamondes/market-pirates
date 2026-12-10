import { useEffect, useState } from 'react'
import { findingsApi, pointsApi } from '../lib/api.js'
import { authApi } from '../lib/useAuth.js'
import { Empty, fmt, fmtDate } from '../components/ui.jsx'

export default function PirateView({ user, profile, balance, unlocks, rewards, requireAuth, onCapture, go, version }) {
  const [mine, setMine] = useState([])
  const [tx, setTx] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    setLoading(true)
    Promise.all([findingsApi.mine(user.id), pointsApi.history()])
      .then(([f, t]) => { setMine(f); setTx(t) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [user, version])

  if (!user) {
    return (
      <div className="page center">
        <img src="/brand/icon-white.webp" alt="" className="big-icon" />
        <h1>My Pirate</h1>
        <p className="lead">Crea tu cuenta para guardar tus hallazgos y puntos en la nube, desde cualquier dispositivo.</p>
        <button className="btn btn-primary" onClick={() => requireAuth()}>Crear cuenta o entrar</button>
      </div>
    )
  }

  const earned = tx.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0)
  const spent = -tx.filter((t) => t.amount < 0).reduce((a, t) => a + t.amount, 0)
  const unlocked = rewards.filter((r) => unlocks.some((u) => u.reward_id === r.id))

  return (
    <div className="page">
      <header className="pirate-head">
        <div className="avatar"><img src="/brand/icon-white.webp" alt="" /></div>
        <div>
          <p className="kicker">My Pirate</p>
          <h1>{profile?.alias || '…'}</h1>
        </div>
      </header>

      <div className="balance-card">
        <span>Saldo disponible</span>
        <b>{fmt(balance)} <small>pts</small></b>
        <div className="balance-meta">
          <span>{mine.length} hallazgos</span><span>+{fmt(earned)} ganados</span><span>−{fmt(spent)} canjeados</span>
        </div>
        <button className="btn btn-dark btn-small" onClick={() => go('treasure')}>Ir al Treasure Room →</button>
      </div>

      <section className="block">
        <h2>Tesoros desbloqueados</h2>
        {unlocked.length ? (
          <div className="swipe">{unlocked.map((r) => <button key={r.id} className="reward unlocked live" onClick={() => go('treasure')}><span className="tag">Desbloqueado</span><h3>{r.title}</h3></button>)}</div>
        ) : <Empty title="Aún sin tesoros" text="Junta 1.000 pts y desbloquea el Radar de Publicidad Urbana." />}
      </section>

      <section className="block">
        <h2>Mis hallazgos</h2>
        {loading ? <p className="muted">Cargando…</p> : mine.length ? (
          <div className="swipe">
            {mine.map((f) => (
              <div key={f.id} className="fcard">
                {f.image_url ? <img src={f.image_url} alt={f.brand} loading="lazy" /> : <div className="noimg">{f.brand.slice(0, 2).toUpperCase()}</div>}
                <div className="fmeta"><strong>{f.brand}</strong><span>{f.ad_type}</span><em>+{f.points} pts</em></div>
              </div>
            ))}
          </div>
        ) : <Empty title="Tu mapa está vacío" text="Sal a cazar tu primera publicidad." action={<button className="btn btn-primary btn-small" onClick={onCapture}>Capturar hallazgo</button>} />}
      </section>

      <section className="block">
        <h2>Historial de puntos</h2>
        {tx.length ? (
          <ul className="ledger">
            {tx.map((t) => (
              <li key={t.id}>
                <div><strong>{t.description}</strong><span>{fmtDate(t.created_at)}</span></div>
                <b className={t.amount < 0 ? 'neg' : ''}>{t.amount > 0 ? '+' : ''}{fmt(t.amount)}</b>
              </li>
            ))}
          </ul>
        ) : <p className="muted">Sin movimientos todavía.</p>}
      </section>

      <button className="btn btn-ghost block-btn" onClick={() => authApi.signOut()}>Cerrar sesión</button>
    </div>
  )
}
