import { useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase.js'
import { profileApi, pointsApi } from './api.js'

// Sesión persistente de Supabase Auth + perfil + saldo.
export function useAuth() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [balance, setBalance] = useState(0)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!supabase) return setReady(true)
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const user = session?.user || null

  const refresh = useCallback(async () => {
    if (!user) {
      setProfile(null)
      setBalance(0)
      return
    }
    try {
      const [p, b] = await Promise.all([profileApi.get(user.id), pointsApi.balance()])
      setProfile(p)
      setBalance(b || 0)
    } catch (e) {
      console.error(e)
    }
  }, [user])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { user, session, profile, balance, ready, refresh }
}

export const authApi = {
  signUp: (email, password, alias) =>
    supabase.auth.signUp({ email, password, options: { data: { alias }, emailRedirectTo: window.location.origin } }),
  signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
  signOut: () => supabase.auth.signOut(),
  resetPassword: (email) => supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/#reset' }),
  updatePassword: (password) => supabase.auth.updateUser({ password }),
}
