import { useCallback, useState } from 'react'
import MapView from './MapView.jsx'
import { supabase, BUCKET } from './supabase.js'
import { compressImage } from './image.js'

const AD_TYPES = ['Valla publicitaria', 'Paradero', 'Pantalla digital', 'Metro', 'Mural', 'Punto de venta', 'Vehículo', 'Otro']
const INDUSTRIES = ['Retail', 'Bebidas', 'Alimentos', 'Banca', 'Telecomunicaciones', 'Entretenimiento', 'Tecnología', 'Automotriz', 'Otro']

export default function CaptureSheet({ onClose, onSaved }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [brand, setBrand] = useState('')
  const [adType, setAdType] = useState('')
  const [industry, setIndustry] = useState('')
  const [notes, setNotes] = useState('')
  const [loc, setLoc] = useState(null)
  const [source, setSource] = useState('manual')
  const [gpsMsg, setGpsMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [err, setErr] = useState('')

  const points = 10 + (file ? 5 : 0) + (source === 'gps' ? 5 : 0)

  const onFile = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setErr('')
    try {
      const blob = await compressImage(f)
      setFile(blob)
      setPreview(URL.createObjectURL(blob))
    } catch {
      setErr('No pudimos leer esa imagen. Prueba con otra (JPG o PNG).')
    }
  }

  const getGps = () => {
    if (!navigator.geolocation) {
      setGpsMsg('Tu navegador no permite GPS. Elige el punto en el mapa.')
      return
    }
    setGpsMsg('Buscando tu ubicación…')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLoc({ lat: p.coords.latitude, lng: p.coords.longitude })
        setSource('gps')
        setGpsMsg(`GPS listo (±${Math.round(p.coords.accuracy)} m)`)
      },
      () => setGpsMsg('No pudimos obtener el GPS. Toca el mapa para marcar el punto.'),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    )
  }

  const onPick = useCallback((p) => {
    setLoc(p)
    setSource('manual')
    setGpsMsg('Ubicación marcada en el mapa')
  }, [])

  const save = async (e) => {
    e.preventDefault()
    setErr('')
    if (!brand.trim() || !adType) return setErr('Indica la marca y el formato publicitario.')
    if (!loc) return setErr('Agrega la ubicación: usa el GPS o toca el mapa.')
    if (!supabase) return setErr('Supabase no está configurado.')
    setBusy(true)
    try {
      let image_url = null
      if (file) {
        setStatus('Subiendo foto…')
        const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.jpg`
        const up = await withRetry(() => supabase.storage.from(BUCKET).upload(path, file, { contentType: 'image/jpeg', upsert: false }))
        if (up.error) throw up.error
        image_url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
      }
      setStatus('Guardando hallazgo…')
      const row = {
        brand: brand.trim().slice(0, 80),
        ad_type: adType,
        latitude: loc.lat,
        longitude: loc.lng,
        image_url,
        location_source: source,
        industry: industry || null,
        notes: notes.trim().slice(0, 280) || null,
        points,
        is_demo: false,
      }
      const res = await withRetry(() => supabase.from('findings').insert(row).select().single())
      if (res.error) throw res.error
      onSaved(res.data)
    } catch (e2) {
      console.error(e2)
      setErr('No se pudo guardar (¿conexión inestable?). Tus datos siguen aquí: vuelve a intentar.')
    } finally {
      setBusy(false)
      setStatus('')
    }
  }

  return (
    <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <form className="sheet" onSubmit={save}>
        <div className="sheet-head">
          <h2>Capturar hallazgo</h2>
          <button type="button" className="x" onClick={onClose} disabled={busy} aria-label="Cerrar">×</button>
        </div>

        <label className={`photo ${preview ? 'has' : ''}`}>
          {preview ? <img src={preview} alt="Vista previa" /> : <span>📷 Tomar foto o subir imagen</span>}
          <input type="file" accept="image/*" capture="environment" onChange={onFile} />
        </label>

        <div className="field">
          <span>Ubicación</span>
          <div className="row">
            <button type="button" className="btn btn-small" onClick={getGps}>📍 Usar mi GPS</button>
            <small>{gpsMsg || 'o toca el mapa para marcar'}</small>
          </div>
          <MapView onPick={onPick} picked={loc} className="pick-map" zoom={13} />
        </div>

        <label className="field">
          <span>Marca *</span>
          <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Ej: Coca-Cola" maxLength={80} required />
        </label>

        <div className="field">
          <span>Formato publicitario *</span>
          <div className="chips">
            {AD_TYPES.map((t) => (
              <button type="button" key={t} className={`chip ${adType === t ? 'on' : ''}`} onClick={() => setAdType(t)}>{t}</button>
            ))}
          </div>
        </div>

        <label className="field">
          <span>Industria</span>
          <select value={industry} onChange={(e) => setIndustry(e.target.value)}>
            <option value="">Selecciona (opcional)</option>
            {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
          </select>
        </label>

        <label className="field">
          <span>Notas</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={280} rows={2} placeholder="Mensaje, promoción, contexto…" />
        </label>

        {err && <div className="alert">{err}</div>}

        <button className="btn btn-primary block" disabled={busy}>
          {busy ? status || 'Guardando…' : `Guardar hallazgo · +${points} pts`}
        </button>
      </form>
    </div>
  )
}

async function withRetry(fn, tries = 3) {
  let last
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fn()
      if (!r.error) return r
      last = r
      if (r.error?.status && r.error.status < 500 && r.error.status !== 408) return r
    } catch (e) {
      last = { error: e }
    }
    await new Promise((res) => setTimeout(res, 800 * (i + 1)))
  }
  return last
}
