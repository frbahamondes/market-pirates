// Niveles e insignias (calculados desde datos reales de Supabase).
export const LEVELS = [
  { name: 'Grumete', min: 0 },
  { name: 'Corsario', min: 500 },
  { name: 'Capitán', min: 1500 },
  { name: 'Leyenda', min: 3000 },
]

export function levelFor(earned) {
  let i = 0
  LEVELS.forEach((l, idx) => { if (earned >= l.min) i = idx })
  const cur = LEVELS[i]
  const next = LEVELS[i + 1]
  const pct = next ? Math.round(((earned - cur.min) / (next.min - cur.min)) * 100) : 100
  return { ...cur, n: i + 1, next, pct }
}

export function badgesFor(findings) {
  const photos = findings.filter((f) => f.image_url).length
  const gps = findings.filter((f) => f.location_source === 'gps').length
  const formats = new Set(findings.map((f) => f.ad_type)).size
  const conf = findings.filter((f) => f.is_confirmation).length
  return [
    { id: 'first', icon: '🏴', name: 'Primer botín', desc: 'Tu primer hallazgo', got: findings.length >= 1 },
    { id: 'hawk', icon: '🦅', name: 'Ojo de halcón', desc: '5 hallazgos', got: findings.length >= 5 },
    { id: 'photo', icon: '📸', name: 'Fotógrafo urbano', desc: '3 hallazgos con foto', got: photos >= 3 },
    { id: 'gps', icon: '📍', name: 'Navegante GPS', desc: 'Un hallazgo con GPS', got: gps >= 1 },
    { id: 'multi', icon: '🧭', name: 'Multiformato', desc: '3 formatos distintos', got: formats >= 3 },
    { id: 'confirm', icon: '🤝', name: 'Verificador', desc: 'Confirma un hallazgo', got: conf >= 1 },
  ]
}
