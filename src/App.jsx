import { useCallback, useEffect, useMemo, useState } from 'react'
import MapView from './MapView.jsx'
import CaptureSheet from './CaptureSheet.jsx'
import { supabase } from './supabase.js'

const LS_POINTS = 'mp_points'

export default function App() {
  const [findings, setFindings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [highlightId, setHighlightId] = useState(null)
  const [myPoints, setMyPoints] = useState(() => Number(localStorage.getItem(LS_POINTS) || 0))
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    if (!supabase) {
      setError('Falta configurar Supabase (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).')
      setLoading(false)
      return
    }
    const { data, error } = await supabase.from('findings').select('*').order('created_at', { ascending: false }).limit(500)
    if (error) setError('No pudimos cargar los hallazgos. Revisa tu conexión y reintenta.')
    else {
      setFindings(data)
      setError('')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    if (!supabase) return
    // Supabase Realtime: los hallazgos de otros piratas aparecen en vivo
    const ch = supabase
      .channel('findings-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'findings' }, (p) => {
        setFindings((prev) => (prev.some((f) => f.id === p.new.id) ? prev : [p.new, ...prev]))
      })
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [load])

  const onSaved = (f) => {
    setFindings((prev) => (prev.some((x) => x.id === f.id) ? prev : [f, ...prev]))
    setHighlightId(f.id)
    const total = myPoints + f.points
    setMyPoints(total)
    localStorage.setItem(LS_POINTS, String(total))
    setOpen(false)
    setToast(`¡Botín capturado! +${f.points} pts`)
    setTimeout(() => setToast(''), 3500)
    document.getElementById('mapa')?.scrollIntoView({ behavior: 'smooth' })
  }

  const stats = useMemo(() => {
    const brands = {}
    const types = {}
    findings.forEach((f) => {
      brands[f.brand] = (brands[f.brand] || 0) + 1
      types[f.ad_type] = (types[f.ad_type] || 0) + 1
    })
    const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5)
    return { total: findings.length, brands: Object.keys(brands).length, topBrands: top(brands), topTypes: top(types) }
  }, [findings])

  return (
    <div className="app">
      <header className="topbar">
        <a href="#" className="logo" aria-label="Market Pirates">
          <span className="logo-mark">MP</span>
          <span className="logo-word">MARKET<b>PIRATES</b></span>
        </a>
        <div className="loot" title="Tus puntos (guardados en este dispositivo)">
          <span>Botín</span> <strong>{myPoints}</strong> pts
        </div>
      </header>

      <div className="top">
      <section className="hero">
        <p className="kicker">Collaborative Market Intelligence · Santiago</p>
        <p className="tagline">Hunt. Capture. Discover.</p>
        <h1>
          El mundo es tu mapa. <span>La información es tu tesoro.</span>
        </h1>
        <p className="lead">
          Explora la ciudad, captura publicidad y transforma tus descubrimientos en inteligencia de mercado colectiva.
        </p>
        <div className="hero-cta">
          <button className="btn btn-primary" onClick={() => setOpen(true)}>
            <CamIcon /> Capturar hallazgo
          </button>
          <a className="btn btn-ghost" href="#mapa">Ver el mapa</a>
        </div>
        <div className="kpis">
          <div><strong>{stats.total}</strong><span>hallazgos</span></div>
          <div><strong>{stats.brands}</strong><span>marcas</span></div>
          <div><strong>{findings.filter((f) => !f.is_demo).length}</strong><span>capturas reales</span></div>
        </div>
      </section>

      <section id="mapa" className="map-section">
        <div className="section-head">
          <h2>Mapa del tesoro</h2>
          <span className="legend"><i className="dot lime" /> comunidad <i className="dot ivory" /> demo</span>
        </div>
        {error && (
          <div className="alert">
            {error} <button onClick={load}>Reintentar</button>
          </div>
        )}
        <div className="map-wrap">
          <MapView findings={findings} highlightId={highlightId} className="main-map" />
          {loading && <div className="map-loading">Cargando hallazgos…</div>}
        </div>
      </section>
      </div>

      <section className="how">
        <h2>Cómo funciona</h2>
        <ol>
          <li><b>01</b><h3>Hunt</h3><p>Sal a la calle y detecta publicidad: vallas, paraderos, pantallas, metro, murales.</p></li>
          <li><b>02</b><h3>Capture</h3><p>Toma una foto, marca la ubicación por GPS o en el mapa y clasifica marca y formato.</p></li>
          <li><b>03</b><h3>Discover</h3><p>Tu hallazgo aparece en el mapa colectivo y ganas puntos para acceder a estudios de mercado.</p></li>
        </ol>
      </section>

      <section className="intel">
        <div className="card">
          <h3>Marcas más vistas</h3>
          <Bars rows={stats.topBrands} />
        </div>
        <div className="card">
          <h3>Formatos detectados</h3>
          <Bars rows={stats.topTypes} />
        </div>
        <div className="card points">
          <h3>Puntos</h3>
          <ul>
            <li><span>Hallazgo registrado</span><b>+10</b></li>
            <li><span>Con fotografía</span><b>+5</b></li>
            <li><span>Ubicación GPS</span><b>+5</b></li>
          </ul>
          <p className="muted">Los puntos se canjearán por estudios e informes de mercado.</p>
        </div>
      </section>

      <section className="feed">
        <div className="section-head">
          <h2>Últimos hallazgos</h2>
        </div>
        <div className="feed-grid">
          {findings.slice(0, 9).map((f) => (
            <button key={f.id} className="feed-item" onClick={() => { setHighlightId(f.id); document.getElementById('mapa')?.scrollIntoView({ behavior: 'smooth' }) }}>
              {f.image_url ? <img src={f.image_url} alt={f.brand} loading="lazy" /> : <div className="noimg">{f.brand.slice(0, 2).toUpperCase()}</div>}
              <div>
                <strong>{f.brand}</strong>
                <span>{f.ad_type}{f.industry ? ` · ${f.industry}` : ''}</span>
                <em>+{f.points} pts {f.is_demo && '· demo'}</em>
              </div>
            </button>
          ))}
        </div>
      </section>

      <footer className="footer">
        <div className="logo-word">MARKET<b>PIRATES</b></div>
        <p>Democratizamos el acceso a inteligencia de mercado. Construido en Supabase Builder Day Santiago con Supabase Database, Storage y Realtime.</p>
        <p className="muted">Los puntos del MVP se guardan en tu dispositivo. Los datos marcados como "demo" son de ejemplo.</p>
      </footer>

      <button className="fab" onClick={() => setOpen(true)} aria-label="Capturar hallazgo">
        <CamIcon /> Capturar
      </button>

      {open && <CaptureSheet onClose={() => setOpen(false)} onSaved={onSaved} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function Bars({ rows }) {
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

export function CamIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8h4l2-3h6l2 3h4v12H3z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </svg>
  )
}
