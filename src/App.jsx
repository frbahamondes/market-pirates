import { useCallback, useEffect, useState } from 'react'
import { supabase } from './lib/supabase.js'
import { useAuth } from './lib/useAuth.js'
import { findingsApi, pointsApi, rewardsApi, missionsApi } from './lib/api.js'
import CoinRain from './components/CoinRain.jsx'
import CaptureSheet, { hasPendingDraft } from './components/CaptureSheet.jsx'
import AuthSheet from './components/AuthSheet.jsx'
import { CamIcon, Icons, fmt } from './components/ui.jsx'
import ExploreView from './views/ExploreView.jsx'
import MissionsView from './views/MissionsView.jsx'
import TreasureView from './views/TreasureView.jsx'
import PirateView from './views/PirateView.jsx'

const TABS = [
  { id: 'explore', label: 'Explorar' },
  { id: 'missions', label: 'Misiones' },
  { id: 'capture', label: 'Capturar' },
  { id: 'treasure', label: 'Tesoro' },
  { id: 'pirate', label: 'Mi Pirata' },
]
const tabFromHash = () => {
  const h = window.location.hash.replace('#/', '').replace('#', '')
  return TABS.some((t) => t.id === h && h !== 'capture') ? h : 'explore'
}

export default function App() {
  const { user, session, profile, balance, refresh } = useAuth()
  const [tab, setTab] = useState(tabFromHash)
  const [findings, setFindings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rules, setRules] = useState(null)
  const [rewards, setRewards] = useState([])
  const [missions, setMissions] = useState([])
  const [unlocks, setUnlocks] = useState([])
  const [tx, setTx] = useState([])
  const [captureOpen, setCaptureOpen] = useState(false)
  const [autoSave, setAutoSave] = useState(false)
  const [auth, setAuth] = useState(null) // { reason, then }
  const [highlightId, setHighlightId] = useState(null)
  const [celebration, setCelebration] = useState(null)
  const [version, setVersion] = useState(0)

  const go = (id) => {
    if (id === 'capture') return setCaptureOpen(true)
    setTab(id)
    window.location.hash = '/' + id
    window.scrollTo({ top: 0 })
  }
  useEffect(() => {
    const h = () => setTab(tabFromHash())
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])

  const loadFindings = useCallback(async () => {
    if (!supabase) { setError('Falta configurar Supabase.'); setLoading(false); return }
    try {
      setFindings(await findingsApi.list())
      setError('')
    } catch {
      setError('No pudimos cargar los hallazgos. Revisa tu conexión.')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadFindings()
    if (!supabase) return
    pointsApi.rules().then(setRules).catch(() => {})
    rewardsApi.list().then(setRewards).catch(() => {})
    missionsApi.list().then(setMissions).catch(() => {})
    const ch = supabase
      .channel('findings-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'findings' }, (p) => {
        setFindings((prev) => (prev.some((f) => f.id === p.new.id) ? prev : [p.new, ...prev]))
      })
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [loadFindings])

  const loadPersonal = useCallback(async () => {
    if (!user) { setUnlocks([]); setTx([]); return }
    const [u, t] = await Promise.all([rewardsApi.unlocks(), pointsApi.history()]).catch(() => [[], []])
    setUnlocks(u); setTx(t)
  }, [user])
  useEffect(() => { loadPersonal() }, [loadPersonal])

  // Si quedó un hallazgo pendiente en el dispositivo, reintenta guardarlo al tener sesión.
  useEffect(() => {
    if (user && session?.access_token && hasPendingDraft()) {
      setAutoSave(true)
      setCaptureOpen(true)
    }
  }, [user, session?.access_token])

  const onChanged = async () => {
    await Promise.all([refresh(), loadPersonal()])
    setVersion((v) => v + 1)
  }

  const celebrate = (title, pts, note) => {
    setCelebration({ title, pts, note })
    setTimeout(() => setCelebration(null), note ? 6000 : 3200)
  }

  const requireAuth = (reason, then) => setAuth({ reason, then })

  const onSaved = async (f) => {
    setFindings((prev) => (prev.some((x) => x.id === f.id) ? prev : [f, ...prev]))
    setCaptureOpen(false)
    setHighlightId(f.id)
    await onChanged()
    f.is_confirmation
      ? celebrate('Confirmaste un hallazgo', f.points, `Este anuncio ya estaba en el mapa, por eso sumas +${f.points} por confirmarlo en vez de +100. Tip: mira alrededor, puede haber otros anuncios cerca que nadie ha capturado.`)
      : celebrate('¡Botín capturado!', f.points)
    go('explore')
    setTimeout(() => document.getElementById('mapa')?.scrollIntoView({ behavior: 'smooth' }), 300)
  }

  const common = { user, requireAuth: (r) => requireAuth(r), onCapture: () => setCaptureOpen(true), go, version }

  return (
    <div className="app">
      <header className="topbar">
        <a href="#/explore" className="logo" aria-label="Market Pirates" onClick={(e) => { e.preventDefault(); go('explore') }}>
          <img src="/brand/logo-dark-bg.webp" alt="Market Pirates" className="logo-full" width="168" height="32" />
        </a>
        <nav className="desk-nav">
          {TABS.filter((t) => t.id !== 'capture').map((t) => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => go(t.id)}>{t.label}</button>
          ))}
          <button className="btn btn-primary btn-small" onClick={() => setCaptureOpen(true)}><CamIcon size={18} /> Capturar</button>
        </nav>
        {user ? (
          <button className="loot" onClick={() => go('pirate')} title="Tu saldo">
            <strong>{fmt(balance)}</strong> pts
          </button>
        ) : (
          <button className="loot" onClick={() => requireAuth()}>Entrar</button>
        )}
      </header>

      <main>
        {tab === 'explore' && <ExploreView findings={findings} loading={loading} error={error} reload={loadFindings} highlightId={highlightId} setHighlightId={setHighlightId} onCapture={() => setCaptureOpen(true)} go={go} />}
        {tab === 'missions' && <MissionsView {...common} missions={missions} tx={tx} onChanged={onChanged} celebrate={celebrate} />}
        {tab === 'treasure' && <TreasureView {...common} balance={balance} rewards={rewards} unlocks={unlocks} findings={findings} onChanged={onChanged} celebrate={celebrate} />}
        {tab === 'pirate' && <PirateView {...common} profile={profile} balance={balance} unlocks={unlocks} rewards={rewards} />}
      </main>

      <nav className="bottom-nav" aria-label="Navegación principal">
        {TABS.map((t) =>
          t.id === 'capture' ? (
            <button key={t.id} className="nav-capture" onClick={() => setCaptureOpen(true)} aria-label="Capturar hallazgo">
              <CamIcon size={26} />
            </button>
          ) : (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => go(t.id)}>
              {Icons[t.id]}
              <span>{t.label}</span>
            </button>
          ),
        )}
      </nav>

      {captureOpen && (
        <CaptureSheet
          user={user}
          token={session?.access_token}
          rules={rules}
          onClose={() => { setCaptureOpen(false); setAutoSave(false) }}
          onSaved={(f) => { setAutoSave(false); onSaved(f) }}
          autoSave={autoSave}
          onNeedAuth={() => { setCaptureOpen(false); requireAuth('Último paso: crea tu cuenta para guardar tu hallazgo y ganar puntos. Tu foto y datos quedan guardados y se publican apenas entres.', 'capture') }}
        />
      )}
      {auth && (
        <AuthSheet
          reason={auth.reason}
          onClose={() => setAuth(null)}
          onDone={() => { const then = auth.then; setAuth(null); if (then === 'capture') { setAutoSave(true); setTimeout(() => setCaptureOpen(true), 300) } }}
        />
      )}
      {celebration && celebration.pts > 0 && <CoinRain />}
      {celebration && (
        <div className="celebrate" role="status" onClick={() => setCelebration(null)}>
          <img src="/brand/icon-white.webp" alt="" />
          <strong>{celebration.title}</strong>
          {celebration.pts !== undefined && <b className={celebration.pts < 0 ? 'neg' : ''}>{celebration.pts > 0 ? '+' : ''}{fmt(celebration.pts)} pts</b>}
          {celebration.note && <p className="celebrate-note">{celebration.note}</p>}
        </div>
      )}
    </div>
  )
}
