import MapView from '../components/MapView.jsx'

export default function ExploreView({ findings, loading, error, reload, highlightId, setHighlightId, onCapture, go }) {
  const brands = new Set(findings.map((f) => f.brand.toLowerCase())).size
  return (
    <>
      <div className="top">
        <section className="hero">
          <p className="tagline">Hunt. Capture. Discover.</p>
          <h1>
            El mundo es tu mapa. <span>La información es tu tesoro.</span>
          </h1>
          <p className="lead">
            Explora la ciudad, captura publicidad y transforma tus descubrimientos en inteligencia de mercado colectiva.
          </p>
          <button className="btn btn-primary hero-btn" onClick={onCapture}>Capturar hallazgo</button>
        </section>

        <section id="mapa" className="map-section">
          {error && (
            <div className="alert">
              {error} <button onClick={reload}>Reintentar</button>
            </div>
          )}
          <div className="map-wrap">
            <MapView findings={findings} highlightId={highlightId} className="main-map" />
            {loading && <div className="map-loading">Cargando hallazgos…</div>}
            <div className="map-badge">
              <b>{findings.length}</b> hallazgos · <b>{brands}</b> marcas
            </div>
          </div>
        </section>
      </div>

      <section className="block">
        <h2>Cómo funciona</h2>
        <div className="swipe">
          <article className="scard s1"><b>01 · Contribuye</b><h3>Hunt</h3><p>Detecta publicidad en la calle: vallas, paraderos, pantallas, metro.</p></article>
          <article className="scard s2"><b>02 · Gana</b><h3>Capture</h3><p>Foto + ubicación + marca. Ganas 100 pts por hallazgo y +20 por cada dato extra.</p></article>
          <article className="scard s3"><b>03 · Descubre</b><h3>Discover</h3><p>Canjea tus puntos en el Treasure Room por informes de mercado y beneficios.</p></article>
        </div>
        <button className="btn btn-ghost-lime" onClick={() => go('treasure')}>Ver qué puedes conseguir →</button>
      </section>

      <section className="block">
        <h2>Últimos hallazgos</h2>
        <div className="swipe">
          {findings.slice(0, 12).map((f) => (
            <button key={f.id} className="fcard" onClick={() => { setHighlightId(f.id); document.getElementById('mapa')?.scrollIntoView({ behavior: 'smooth' }) }}>
              {f.image_url ? <img src={f.image_url} alt={f.brand} loading="lazy" decoding="async" /> : <div className="noimg">{f.brand.slice(0, 2).toUpperCase()}</div>}
              <div className="fmeta">
                <strong>{f.brand}</strong>
                <span>{f.ad_type}</span>
                <em>{f.is_demo ? 'demo' : `+${f.points} pts`}</em>
              </div>
            </button>
          ))}
        </div>
      </section>

      <footer className="footer">
        <p>Hecho en Supabase Builder Day Santiago · Supabase Auth, Database, Storage y Realtime.</p>
        <p className="muted">Los pines blancos son datos demo; los verdes, capturas reales de la comunidad.</p>
      </footer>
    </>
  )
}
