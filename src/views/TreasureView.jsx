import { useState } from 'react'
import RadarReport from './RadarReport.jsx'
import { fmt } from '../components/ui.jsx'
import { rewardsApi, friendlyError } from '../lib/api.js'

const CATS = ['Inteligencia de mercado', 'Desarrollo profesional', 'Experiencias y beneficios']

export default function TreasureView({ user, balance, rewards, unlocks, findings, requireAuth, onChanged, celebrate }) {
  const [open, setOpen] = useState(null)
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const has = (id) => unlocks.some((u) => u.reward_id === id)

  const redeem = async (r) => {
    if (!user) return requireAuth('Inicia sesión para canjear tus puntos.')
    setErr(''); setBusy(r.id)
    try {
      await rewardsApi.redeem(r.id)
      await onChanged()
      celebrate(`¡Desbloqueaste ${r.title}!`, -r.cost)
      if (!r.download_url) setOpen(r.id)
    } catch (e) {
      setErr(friendlyError(e))
    } finally {
      setBusy('')
    }
  }

  if (open === 'radar-urbano' && has('radar-urbano')) return <RadarReport findings={findings} onBack={() => setOpen(null)} />

  return (
    <div className="page">
      <header className="page-head">
        <p className="kicker">Treasure Room</p>
        <h1>Canjea puntos por conocimiento</h1>
        <p className="lead">Tus capturas valen. Úsalas para desbloquear informes, aprendizaje y experiencias.</p>
        <div className="balance-pill">{user ? <>Tienes <b>{fmt(balance)}</b> pts</> : 'Inicia sesión para ver tu saldo'}</div>
      </header>
      {err && <div className="alert">{err}</div>}
      {CATS.map((cat) => (
        <section key={cat} className="block">
          <h2>{cat}</h2>
          <div className="swipe">
            {rewards.filter((r) => r.category === cat).map((r) => {
              const unlocked = has(r.id)
              const missing = Math.max(0, r.cost - balance)
              return (
                <article key={r.id} className={`reward ${r.available ? 'live' : 'soon'} ${unlocked ? 'unlocked' : ''}`}>
                  <span className="tag">{unlocked ? 'Desbloqueado' : r.available ? 'Disponible' : 'Próximamente'}</span>
                  <h3>{r.title}</h3>
                  {r.description && <p>{r.description}</p>}
                  <div className="reward-foot">
                    <b>{fmt(r.cost)} pts</b>
                    {r.available && unlocked && (r.download_url
                      ? <a className="btn btn-primary btn-small" href={r.download_url} target="_blank" rel="noopener">Abrir y descargar</a>
                      : <button className="btn btn-primary btn-small" onClick={() => setOpen(r.id)}>Abrir informe</button>)}
                    {r.available && !unlocked && (
                      <button className="btn btn-primary btn-small" disabled={busy === r.id || (user && missing > 0)} onClick={() => redeem(r)}>
                        {busy === r.id ? 'Canjeando…' : !user ? 'Entrar para canjear' : missing > 0 ? `Te faltan ${fmt(missing)}` : 'Canjear'}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
