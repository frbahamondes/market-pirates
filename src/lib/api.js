// Acceso a datos de Supabase: hallazgos, puntos, recompensas y misiones.
import { supabase, BUCKET } from './supabase.js'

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
  uploadPhoto: async (blob) => {
    const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.jpg`
    unwrap(await withRetry(() => supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false })))
    return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
  },
  // user_id y points los fija el servidor (trigger); el cliente no decide puntos.
  create: async (row) => unwrap(await withRetry(() => supabase.from('findings').insert({ ...row, is_demo: false }).select().single())),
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
