// Acceso a datos de Supabase: hallazgos, puntos, recompensas y misiones.
import { supabase, BUCKET, SUPABASE_URL, SUPABASE_KEY } from './supabase.js'

export function timeout(promise, ms, msg) {
  return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))])
}

export async function withRetry(fn, tries = 3) {
  let last
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fn()
      if (!r.error) return r
      last = r
      const st = r.error?.status
      if (st && st < 500 && st !== 408) return r
    } catch (e) {
      last = { error: e }
    }
    await new Promise((res) => setTimeout(res, 800 * (i + 1)))
  }
  return last
}

function unwrap({ data, error }) {
  if (error) throw error
  return data
}

export const findingsApi = {
  list: async () => unwrap(await withRetry(() => supabase.from('findings').select('*').order('created_at', { ascending: false }).limit(1000))),
  mine: async (uid) => unwrap(await supabase.from('findings').select('*').eq('user_id', uid).order('created_at', { ascending: false })),
  // Subida directa a Storage con el token de la sesión (evita bloqueos del cliente) + timeout y reintento.
  uploadPhoto: async (blob, token) => {
    const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.jpg`
    let lastErr
    for (let i = 0; i < 2; i++) {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 30000)
      try {
        const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
          method: 'POST',
          headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' },
          body: blob,
          signal: ctrl.signal,
        })
        clearTimeout(t)
        if (res.ok) return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`
        lastErr = new Error(`Error al subir la foto (${res.status})`)
        if (res.status < 500) break
      } catch (e) {
        clearTimeout(t)
        lastErr = e.name === 'AbortError' ? new Error('La foto tardó demasiado en subir (conexión lenta).') : e
      }
    }
    throw lastErr
  },
  // user_id y points los fija el servidor (trigger); el cliente no decide puntos.
  create: async (row) => unwrap(await timeout(withRetry(() => supabase.from('findings').insert({ ...row, is_demo: false }).select().single()), 25000, 'Guardar tardó demasiado (conexión lenta).')),
}

export const pointsApi = {
  rules: async () => {
    const rows = unwrap(await supabase.from('point_rules').select('*'))
    return Object.fromEntries(rows.map((r) => [r.key, r.value]))
  },
  balance: async () => unwrap(await supabase.rpc('my_balance')),
  history: async () => unwrap(await supabase.from('point_transactions').select('*').order('created_at', { ascending: false }).limit(100)),
}

export const rewardsApi = {
  list: async () => unwrap(await supabase.from('rewards').select('*').order('sort')),
  unlocks: async () => unwrap(await supabase.from('reward_unlocks').select('*')),
  redeem: async (id) => unwrap(await supabase.rpc('redeem_reward', { p_reward_id: id })),
}

export const missionsApi = {
  list: async () => unwrap(await supabase.from('missions').select('*').order('sort')),
  progress: async (id) => unwrap(await supabase.rpc('mission_progress', { p_mission_id: id })),
  claim: async (id) => unwrap(await supabase.rpc('claim_mission', { p_mission_id: id })),
}

export const profileApi = {
  get: async (uid) => unwrap(await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()),
}

export function friendlyError(e) {
  const m = e?.message || String(e)
  if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.'
  if (/already registered/i.test(m)) return 'Ese correo ya tiene cuenta. Inicia sesión.'
  if (/Email not confirmed/i.test(m)) return 'Confirma tu correo antes de entrar (revisa tu bandeja).'
  if (/Password should be/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres.'
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Sin conexión. Reintenta en unos segundos.'
  return m
}
