import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/auth-context'
import { Brand } from '../components/AppShell'
import { ArrowLeft, CheckIcon, ChevronRight, LogOutIcon, UserIcon } from '../components/Icons'

function formatDeactivatedAt(value?: string | null): string | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(date)
  } catch {
    return date.toLocaleString()
  }
}

export default function InactiveAccountPage() {
  const { user, profile, activateAccount, logout } = useAuth()
  const navigate = useNavigate()
  const [isActivating, setIsActivating] = useState(false)
  const [error, setError] = useState('')

  const deactivatedLabel = formatDeactivatedAt(user?.deactivatedAt)

  const handleActivate = async () => {
    setError('')
    setIsActivating(true)
    try {
      await activateAccount()
      navigate('/app', { replace: true })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reactivate your account. Please try again.')
    } finally {
      setIsActivating(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <main className="relative isolate flex min-h-dvh flex-col justify-between overflow-x-hidden bg-[#F4F1EA] px-5 py-6 text-[#24372C] antialiased sm:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-28 -z-10 size-96 rounded-full bg-[#E6E0D5] blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-28 -z-10 size-96 rounded-full bg-[#DDE6DF] blur-3xl" />

      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4">
        <Brand to="/account-inactive" />
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8D2C8] bg-white px-3.5 py-2 text-xs font-semibold text-[#24372C] transition hover:bg-[#EAE4D9]"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to login</span>
        </button>
      </header>

      <section
        aria-labelledby="inactive-account-title"
        className="mx-auto my-8 w-full max-w-md rounded-3xl border border-[#D8D2C8] bg-[#FBFAF6] p-6 shadow-[0_24px_64px_-24px_rgba(36,55,44,0.28)] sm:p-8"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-[#E6E0D5] text-[#24372C] shadow-[inset_0_0_0_1px_#D5CEC2]">
            <UserIcon className="size-6" />
          </span>
          <span className="rounded-full border border-[#F59E0B]/40 bg-[#FFF4D6] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#8A6418] uppercase">
            Inactive Profile
          </span>
        </div>

        <h1 id="inactive-account-title" className="mt-5 text-2xl font-bold tracking-tight text-[#24372C]">
          Your account is inactive
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#657067]">
          You previously deleted or deactivated your account, so your profile, posts, and reels are currently hidden from other users.
        </p>

        <div className="mt-5 rounded-2xl border border-[#EAE7DF] bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#24372C]">{profile.name}</p>
              <p className="truncate text-xs text-[#657067]">@{profile.username}</p>
            </div>
            <span className="shrink-0 rounded-lg bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-bold text-[#4B5563]">
              {user?.status || 'INACTIVE'}
            </span>
          </div>
          {deactivatedLabel && (
            <p className="mt-3 border-t border-[#EAE7DF] pt-2.5 text-xs text-[#657067]">
              Deactivated on <strong className="font-semibold text-[#24372C]">{deactivatedLabel}</strong>
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-[#FCA5A5] bg-[#FEE2E2] p-3 text-xs font-semibold text-[#DC2626]">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleActivate}
            disabled={isActivating}
            style={{ color: '#F4F1EA', backgroundColor: '#24372C' }}
            className="group flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold shadow-[0_14px_30px_-14px_rgba(36,55,44,0.85)] transition hover:bg-[#2F4739] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CheckIcon className="size-4" />
            <span>{isActivating ? 'Reactivating account...' : 'Activate my account'}</span>
            <ChevronRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isActivating}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D8D2C8] bg-white px-4 text-xs font-bold text-[#24372C] transition hover:bg-[#F1EEE7] disabled:opacity-60"
          >
            <LogOutIcon className="size-4" />
            <span>Sign out</span>
          </button>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-3xl items-center justify-between text-[11px] text-[#24372C]/50">
        <span>© 2026 Drama.Money</span>
        <span>Your profile will be restored as soon as you activate it.</span>
      </footer>
    </main>
  )
}
