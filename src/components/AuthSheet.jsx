import { useState } from 'react'
import { authApi } from '../lib/useAuth.js'
import { friendlyError } from '../lib/api.js'

export default function AuthSheet({ onClose, onDone, reason }) {
  const [mode, setMode] = useState('signup') // signup | login | reset
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [alias, setAlias] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setErr(''); setInfo(''); setBusy(true)
    try {
      if (mode === 'reset') {
        const { error } = await authApi.resetPassword(email)
        if (error) throw error
        setInfo('Te enviamos un enlace para cambiar tu contraseña.')
      } else if (mode === 'signup') {
        if (alias.trim().length < 2) throw new Error('Elige un alias de al menos 2 caracteres.')
        const { data, error } = await authApi.signUp(email, password, alias.trim())
        if (error) throw error
        if (data.session) onDone()
        else setInfo('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.')
      } else {
        const { error } = await authApi.signIn(email, password)
        if (error) throw error
        onDone()
      }
    } catch (e2) {
      setErr(friendlyError(e2))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <form className="sheet auth" onSubmit={submit}>
        <div className="sheet-head">
          <h2>{mode === 'signup' ? 'Únete a la tripulación' : mode === 'login' ? 'Bienvenido de vuelta' : 'Recuperar acceso'}</h2>
          <button type="button" className="x" onClick={onClose} aria-label="Cerrar">×</button>
        </div>
        {reason && <p className="muted">{reason}</p>}
        {mode !== 'reset' && (
          <div className="seg">
            <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Crear cuenta</button>
            <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Iniciar sesión</button>
          </div>
        )}
        {mode === 'signup' && (
          <label className="field">
            <span>Alias pirata</span>
            <input value={alias} onChange={(e) => setAlias(e.target.value)} placeholder="Ej: capitana_fran" maxLength={24} autoComplete="nickname" required />
          </label>
        )}
        <label className="field">
          <span>Correo</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        {mode !== 'reset' && (
          <label className="field">
            <span>Contraseña</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required />
          </label>
        )}
        {err && <div className="alert">{err}</div>}
        {info && <div className="ok">{info}</div>}
        <button className="btn btn-primary block" disabled={busy}>
          {busy ? 'Un momento…' : mode === 'signup' ? 'Crear cuenta' : mode === 'login' ? 'Entrar' : 'Enviar enlace'}
        </button>
        {mode === 'login' && <button type="button" className="link" onClick={() => setMode('reset')}>¿Olvidaste tu contraseña?</button>}
        {mode === 'reset' && <button type="button" className="link" onClick={() => setMode('login')}>Volver a iniciar sesión</button>}
      </form>
    </div>
  )
}
