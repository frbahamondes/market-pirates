import { useEffect, useRef } from 'react'
import L from 'leaflet'

const SANTIAGO = [-33.4372, -70.6345]

function pinIcon(color = '#C5F442', big = false) {
  const s = big ? 26 : 18
  return L.divIcon({
    className: 'mp-pin',
    html: `<span style="width:${s}px;height:${s}px;background:${color}"></span>`,
    iconSize: [s, s],
    iconAnchor: [s / 2, s / 2],
  })
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

// Mapa Leaflet + OpenStreetMap. Modo "explorar" (findings) o modo "elegir" (onPick + picked).
export default function MapView({ findings = [], onPick, picked, highlightId, className = '', zoom = 13 }) {
  const el = useRef(null)
  const map = useRef(null)
  const layer = useRef(null)
  const pickMarker = useRef(null)

  useEffect(() => {
    if (map.current) return
    map.current = L.map(el.current, { zoomControl: true, scrollWheelZoom: false, attributionControl: true }).setView(
      picked ? [picked.lat, picked.lng] : SANTIAGO,
      zoom,
    )
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CARTO',
    }).addTo(map.current)
    layer.current = L.layerGroup().addTo(map.current)
    setTimeout(() => map.current && map.current.invalidateSize(), 200)
    return () => {
      map.current.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    if (!map.current || !onPick) return
    const handler = (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng })
    map.current.on('click', handler)
    return () => map.current && map.current.off('click', handler)
  }, [onPick])

  useEffect(() => {
    if (!map.current || !onPick) return
    if (pickMarker.current) pickMarker.current.remove()
    if (picked) {
      pickMarker.current = L.marker([picked.lat, picked.lng], { icon: pickIcon() }).addTo(map.current)
      map.current.panTo([picked.lat, picked.lng])
    }
  }, [picked, onPick])

  useEffect(() => {
    if (!layer.current || onPick) return
    layer.current.clearLayers()
    findings.forEach((f) => {
      const hot = f.id === highlightId
      const m = L.marker([f.latitude, f.longitude], { icon: pinIcon(f.is_demo ? '#F4F2E9' : '#C5F442', hot) })
      const img = f.image_url ? `<img src="${esc(f.image_url)}" alt="" loading="lazy"/>` : ''
      m.bindPopup(
        `<div class="mp-pop">${img}<strong>${esc(f.brand)}</strong><span>${esc(f.ad_type)}${f.industry ? ' · ' + esc(f.industry) : ''}</span>${f.notes ? `<p>${esc(f.notes)}</p>` : ''}<em>+${f.points} pts${f.is_demo ? ' · demo' : ''}</em></div>`,
      )
      m.addTo(layer.current)
      if (hot) {
        map.current.setView([f.latitude, f.longitude], 15)
        m.openPopup()
      }
    })
  }, [findings, highlightId, onPick])

  return <div ref={el} className={`mp-map ${className}`} />
}

function pickIcon() {
  return L.divIcon({ className: 'mp-pin mp-pick', html: '<span></span>', iconSize: [30, 30], iconAnchor: [15, 15] })
}
