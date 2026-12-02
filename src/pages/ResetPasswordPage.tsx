import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Brand } from '../components/AppShell'
import { ArrowLeft } from '../components/Icons'
import { api } from '../services/api'

const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])[\x21-\x7E]{8,64}$/

export default function ResetPasswordPage() {
  const location = useLocation()
  const credentials = useMemo(() => {
    const query = new URLSearchParams(location.search)
    const fragment = new URLSearchParams(location.hash.replace(/^#/, ''))
    return {
      userId: query.get('userId') || fragment.get('userId') || '',
      token: query.get('token') || fragment.get('token') || '',
    }
  }, [location.hash, location.search])
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [complete, setComplete] = useState(false)
  const [error, setError] = useState('')
  const validLink = Boolean(credentials.userId && credentials.token)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!passwordPattern.test(password)) {
      setError('Use 8–64 characters with uppercase, lowercase, a number and a special character, without spaces.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setLoading(true)
    setError('')
    try {
      await api.auth.resetPassword({ ...credentials, newPassword: password })
      setComplete(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reset your password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#E6E0D5] px-4 py-8 antialiased">
      <div className="w-full max-w-[440px]">
        <header className="mb-4 flex items-center justify-between px-1">
          <Brand to="/" />
          <Link to="/login" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#657067] hover:text-[#24372C]"><ArrowLeft className="size-4" />Back to login</Link>
        </header>
        <section className="rounded-2xl border border-[#D8D2C8] bg-white p-7 shadow-[0_18px_50px_-12px_rgba(36,55,44,0.18)] sm:p-8">
          <h1 className="text-center text-2xl font-bold tracking-tight text-[#24372C]">Choose a new password</h1>
          {!validLink ? (
            <div className="mt-6 rounded-xl border border-[#EAC5C0] bg-[#FFF4F2] p-4 text-sm text-[#842B24]">
              This password reset link is incomplete. Request a new link and open it from your email.
              <Link to="/forgot-password" className="mt-3 block font-bold underline">Request a new link</Link>
            </div>
          ) : complete ? (
            <div className="mt-6 rounded-xl border border-[#BDE6DF] bg-[#EAF7F5] p-4 text-sm text-[#1F5C54]">
              Your password has been updated successfully.
              <Link to="/login" className="mt-4 flex h-10 items-center justify-center rounded-xl bg-[#24372C] font-bold text-[#F4F1EA]">Sign in</Link>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 grid gap-4" noValidate>
              <p className="text-sm leading-relaxed text-[#657067]">Use at least 8 characters with uppercase, lowercase, a number and a special character.</p>
              <label className="grid gap-1.5 text-sm font-bold text-[#24372C]">New password<input type="password" value={password} onChange={(event) => { setPassword(event.target.value); setError('') }} autoComplete="new-password" className="h-11 rounded-xl border border-[#DCE0DD] px-3.5 text-base font-normal outline-none focus:border-[#24372C] focus:ring-2 focus:ring-[#24372C]/10" /></label>
              <label className="grid gap-1.5 text-sm font-bold text-[#24372C]">Confirm password<input type="password" value={confirmPassword} onChange={(event) => { setConfirmPassword(event.target.value); setError('') }} autoComplete="new-password" className="h-11 rounded-xl border border-[#DCE0DD] px-3.5 text-base font-normal outline-none focus:border-[#24372C] focus:ring-2 focus:ring-[#24372C]/10" /></label>
              {error && <p role="alert" className="text-sm font-semibold text-[#A52A22]">{error}</p>}
              <button type="submit" disabled={loading || !password || !confirmPassword} className="h-11 rounded-xl bg-[#24372C] text-sm font-bold text-[#F4F1EA] disabled:opacity-60">{loading ? 'Updating password…' : 'Update password'}</button>
            </form>
          )}
        </section>
      </div>
    </main>
  )
}
