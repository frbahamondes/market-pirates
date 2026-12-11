import { useMemo, useState } from 'react'
import MapView from '../components/MapView.jsx'
import { Bars } from '../components/ui.jsx'

// Calcula el informe en vivo desde los hallazgos almacenados en Supabase.
function zoneOf(f) {
  const ns = f.latitude > -33.44 ? 'Norte' : 'Sur'
  const eo = f.longitude > -70.62 ? 'Oriente' : 'Poniente'
  return `${ns} ${eo}`
}
function count(list, key) {
  const m = {}
  list.forEach((f) => { const k = typeof key === 'function' ? key(f) : f[key]; if (k) m[k] = (m[k] || 0) + 1 })
  return Object.entries(m).sort((a, b) => b[1] - a[1])
}

export default function RadarReport({ findings, onBack }) {
  const [includeDemo, setIncludeDemo] = useState(false)
  const real = findings.filter((f) => !f.is_demo)
  const demo = findings.length - real.length
  const data = includeDemo ? findings : real
  const s = useMemo(() => ({
    brands: count(data, (f) => f.brand.trim()).slice(0, 8),
    types: count(data, 'ad_type'),
    industries: count(data, 'industry').slice(0, 6),
    zones: count(data, zoneOf),
    photos: data.filter((f) => f.image_url).slice(0, 12),
  }), [data])

  return (
    <div className="page report">
      <button className="link back" onClick={onBack}>← Treasure Room</button>
      <header className="page-head">
        <p className="kicker">Informe desbloqueado</p>
        <h1>Radar de Publicidad Urbana</h1>
        <p className="lead">Calculado en vivo con los hallazgos de la comunidad en Supabase.</p>
      </header>

      <div className="seg">
        <button className={!includeDemo ? 'on' : ''} onClick={() => setIncludeDemo(false)}>Solo reales ({real.length})</button>
        <button className={includeDemo ? 'on' : ''} onClick={() => setIncludeDemo(true)}>Incluir demo (+{demo})</button>
      </div>
      <p className="muted note">
        Muestra colaborativa y no representativa de todo el mercado. {includeDemo && 'Incluye datos ficticios de demostración.'}
      </p>

      <div className="kpi-row">
        <div><b>{data.length}</b><span>hallazgos</span></div>
        <div><b>{new Set(data.map((f) => f.brand.toLowerCase())).size}</b><span>marcas</span></div>
        <div><b>{data.filter((f) => f.image_url).length}</b><span>con foto</span></div>
      </div>

      {data.length === 0 ? (
        <div className="empty"><strong>Aún no hay capturas reales</strong><p>Sé el primero en alimentar el radar. Activa "Incluir demo" para ver un ejemplo.</p></div>
      ) : (
        <div className="report-grid">
          <div className="card"><h3>Marcas con más registros</h3><Bars rows={s.brands} /></div>
          <div className="card"><h3>Formatos publicitarios</h3><Bars rows={s.types} /></div>
          <div className="card"><h3>Distribución geográfica</h3><Bars rows={s.zones} /><MapView findings={data} className="mini-map" zoom={11} /></div>
          <div className="card"><h3>Industrias</h3><Bars rows={s.industries} /></div>
          <div className="card wide">
            <h3>Evidencias fotográficas</h3>
            {s.photos.length ? (
              <div className="photo-grid">{s.photos.map((f) => <figure key={f.id}><img src={f.image_url} alt={f.brand} loading="lazy" decoding="async" /><figcaption>{f.brand} · {f.ad_type}</figcaption></figure>)}</div>
            ) : <p className="muted">Sin fotografías todavía.</p>}
          </div>
        </div>
      )}
    </div>
  )
}
