import { useCallback, useEffect, useRef, useState } from 'react'
import MapView from './MapView.jsx'
import { compressImage } from '../lib/image.js'
import { findingsApi, friendlyError } from '../lib/api.js'

export const AD_TYPES = ['Valla publicitaria', 'Paradero', 'Pantalla digital', 'Metro', 'Mural', 'Punto de venta', 'Vehículo', 'Otro']
export const INDUSTRIES = ['Retail', 'Bebidas', 'Alimentos', 'Banca', 'Telecomunicaciones', 'Entretenimiento', 'Tecnología', 'Automotriz', 'Otro']
const DRAFT_KEY = 'mp_capture_draft'

// Guarda el borrador (incluida la foto comprimida) para no perderlo al iniciar sesión.
function unmarkPending() { const d = loadDraft(); if (d) localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...d, pending: false })) }
export function hasPendingDraft() { return !!loadDraft()?.pending }
export async function saveDraft(d, blob) {
  let photo = null
  if (blob) photo = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob) })
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...d, photo, pending: true })) } catch { localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...d, pending: true })) }
}
function loadDraft() {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null') } catch { return null }
}
async function dataUrlToBlob(u) { return (await fetch(u)).blob() }

export default function CaptureSheet({ user, token, rules, onClose, onSaved, onNeedAuth, autoSave }) {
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
  const [draftReady, setDraftReady] = useState(false)
  const autoDone = useRef(false)
  const formRef = useRef(null)

  useEffect(() => {
    const d = loadDraft()
    if (!d) return
    setBrand(d.brand || ''); setAdType(d.adType || ''); setIndustry(d.industry || ''); setNotes(d.notes || '')
    if (d.loc) { setLoc(d.loc); setSource(d.source || 'manual') }
    if (d.photo) dataUrlToBlob(d.photo).then((b) => { setFile(b); setPreview(URL.createObjectURL(b)); setDraftReady(true) })
    else setDraftReady(true)
  }, [])

  // Tras crear cuenta, guarda automáticamente el borrador.
  useEffect(() => {
    if (autoSave && draftReady && user && token && !autoDone.current) {
      autoDone.current = true
      setStatus('Guardando tu hallazgo…')
      setTimeout(() => formRef.current?.requestSubmit(), 50)
    }
  }, [autoSave, draftReady, user, token])

  const base = rules?.finding_base ?? 100
  const opt = rules?.optional_field ?? 20
  const points = base + (file ? opt : 0) + (industry ? opt : 0) + (notes.trim() ? opt : 0)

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
    if (!navigator.geolocation) return setGpsMsg('Tu navegador no permite GPS. Toca el mapa.')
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
    if (!user) {
      await saveDraft({ brand, adType, industry, notes, loc, source }, file)
      return onNeedAuth()
    }
    setBusy(true)
    await saveDraft({ brand, adType, industry, notes, loc, source }, file) // queda en el dispositivo hasta confirmar
    try {
      let image_url = null
      if (file) {
        setStatus('Subiendo foto…')
        image_url = await findingsApi.uploadPhoto(file, token)
      }
      setStatus('Guardando hallazgo…')
      const row = await findingsApi.create({
        brand: brand.trim().slice(0, 80),
        ad_type: adType,
        latitude: loc.lat,
        longitude: loc.lng,
        image_url,
        location_source: source,
        industry: industry || null,
        notes: notes.trim().slice(0, 280) || null,
      })
      localStorage.removeItem(DRAFT_KEY)
      onSaved(row)
    } catch (e2) {
      console.error(e2)
      setErr(friendlyError(e2) + ' Tus datos siguen aquí: toca Guardar para reintentar.')
    } finally {
      setBusy(false)
      setStatus('')
    }
  }

  return (
    <div className="sheet-backdrop" onClick={(e) => { if (e.target === e.currentTarget && !busy) { unmarkPending(); onClose() } }}>
      <form className="sheet" onSubmit={save} ref={formRef}>
        <div className="sheet-head">
          <h2>Capturar hallazgo</h2>
          <button type="button" className="x" onClick={() => { unmarkPending(); onClose() }} disabled={busy} aria-label="Cerrar">×</button>
        </div>

        {!user && (
          <div className="steps-hint">
            <b>Sin cuenta todavía</b>
            <span>1. Llena tu hallazgo · 2. Crea tu cuenta en 30 seg · 3. Se guarda solo y ganas puntos. No pierdes nada.</span>
            <button type="button" className="link" onClick={async () => { await saveDraft({ brand, adType, industry, notes, loc, source }, file); onNeedAuth() }}>Prefiero entrar primero →</button>
          </div>
        )}

        <label className={`photo ${preview ? 'has' : ''}`}>
          {preview ? <img src={preview} alt="Vista previa" /> : <span>📷 Tomar foto o subir imagen <small>+{opt} pts</small></span>}
          <input type="file" accept="image/*" capture="environment" onChange={onFile} />
        </label>

        <div className="field">
          <span>Ubicación *</span>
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
          <span>Industria <em>+{opt} pts</em></span>
          <select value={industry} onChange={(e) => setIndustry(e.target.value)}>
            <option value="">Selecciona (opcional)</option>
            {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
          </select>
        </label>

        <label className="field">
          <span>Notas <em>+{opt} pts</em></span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={280} rows={2} placeholder="Mensaje, promoción, contexto…" />
        </label>

        {err && <div className="alert">{err}</div>}

        <button className="btn btn-primary block" disabled={busy}>
          {busy ? status || 'Guardando…' : user ? `Guardar hallazgo · +${points} pts` : `Continuar: crear cuenta y guardar`}
        </button>
      </form>
    </div>
  )
}
