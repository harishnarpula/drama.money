import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/auth-context'
import { api } from '../services/api'
import { Brand } from '../components/AppShell'
import { Toast } from '../components/Toast'
import dramaIcon from '../assets/dramaIcon@3x.png'
import type { LoginFocus, LoginInput } from './login/login3d'
import type { SceneHandle } from './landing/landing3d'
import './login/LoginPage.css'

/*
  Drama.money login page (Dec 2026 redesign, matches the new landing page).
  Light cream + brand green, with gold, deep teal and blue as calm accents. The left panel has a 3D phone (login/login3d.ts, loaded after paint)
  that turns towards the form, looks away while you type your password, and shakes on an error.
  All styles live in login/LoginPage.css under the .lg class. No site header here: the logo sits above the form, and Sign up / Back to home sit below it.
  The login logic below (validation, API call, token handling, redirects) is unchanged from the previous page.
*/

type LoginMode = 'password' | 'otp'
// Keep alternate sign-in code available for a future release, but hide it for now.
const alternateLoginEnabled = false

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Icon({ name }: { name: string }) {
  return <svg className="i" aria-hidden="true"><use href={'#lg-' + name} /></svg>
}

function IconSprite() {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <symbol id="lg-user" viewBox="0 0 24 24"><circle {...p} cx="12" cy="8" r="4" /><path {...p} d="M4 21a8 8 0 0 1 16 0" /></symbol>
      <symbol id="lg-lock" viewBox="0 0 24 24"><rect {...p} x="4" y="10" width="16" height="11" rx="3" /><path {...p} d="M8 10V7a4 4 0 0 1 8 0v3" /></symbol>
      <symbol id="lg-eye" viewBox="0 0 24 24"><path {...p} d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle {...p} cx="12" cy="12" r="3" /></symbol>
      <symbol id="lg-eyeoff" viewBox="0 0 24 24"><path {...p} d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.6 3.5M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" /></symbol>
      <symbol id="lg-arrow" viewBox="0 0 24 24"><path {...p} d="M5 12h14M13 6l6 6-6 6" /></symbol>
      <symbol id="lg-back" viewBox="0 0 24 24"><path {...p} d="m15 18-6-6 6-6" /></symbol>
      <symbol id="lg-check" viewBox="0 0 24 24"><path {...p} d="m5 12 5 5L20 7" /></symbol>
      <symbol id="lg-play" viewBox="0 0 24 24"><path d="M7 4v16l13-8Z" fill="currentColor" /></symbol>
      <symbol id="lg-heart" viewBox="0 0 24 24"><path {...p} d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z" /></symbol>
      <symbol id="lg-wallet" viewBox="0 0 24 24"><path {...p} d="M3 7h16a2 2 0 0 1 2 2v10H5a2 2 0 0 1-2-2zM3 7V6a2 2 0 0 1 2-2h11v3M16 13h5" /></symbol>
      <symbol id="lg-alert" viewBox="0 0 24 24"><circle {...p} cx="12" cy="12" r="9" /><path {...p} d="M12 7.5v5M12 16.2v.3" /></symbol>
      <symbol id="lg-caps" viewBox="0 0 24 24"><path {...p} d="M12 4 4 12h4v5h8v-5h4ZM8 20h8" /></symbol>
    </svg>
  )
}

/* Fades children up when the page opens (CSS animation, turned off for reduced motion) */
function Rise({ delay = 0, children, className = '' }: { delay?: number; children: ReactNode; className?: string }) {
  return <div className={'rise ' + className} style={{ animationDelay: delay + 'ms' }}>{children}</div>
}

function FieldError({ id, text }: { id: string; text?: string }) {
  if (!text) return null
  return <span id={id} className="err"><Icon name="alert" />{text}</span>
}

const waiting = [
  { icon: 'play', tone: 'v', title: 'Jobs and skills reels', text: '1-minute Telugu videos, new every day' },
  { icon: 'heart', tone: 'c', title: 'Your creator studio', text: 'Uploads, reviews, likes and comments' },
  { icon: 'wallet', tone: 's', title: 'Earnings to your UPI', text: '₹20–50 for every approved video' },
]

export default function LoginPage() {
  const { isAuthenticated, isInactive, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mode, setMode] = useState<LoginMode>('password')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [toast, setToast] = useState<string | null>(() => (location.state as { notice?: string } | null)?.notice ?? null)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Look and feel only: which field is focused, the Caps Lock hint, and the 3D panel
  const [focus, setFocus] = useState<LoginFocus>(null)
  const [capsOn, setCapsOn] = useState(false)
  const [no3d, setNo3d] = useState(false)
  const [shake, setShake] = useState(0)
  const stageRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneInput = useRef<LoginInput>({ mouseX: 0, mouseY: 0, focus: null, pulse: 0, loading: false, shake: 0 })
  const redraw = useRef<() => void>(() => {})

  // Shake the phone each time a new error appears
  useEffect(() => {
    if (Object.keys(fieldErrors).length > 0) setShake((n) => n + 1)
  }, [fieldErrors])

  // Keep the 3D scene's input up to date
  useEffect(() => {
    Object.assign(sceneInput.current, { focus, pulse: identifier.length + password.length + phone.length + otp.length, loading, shake })
    redraw.current()
  }, [focus, identifier, password, phone, otp, loading, shake])

  // The 3D phone. three.js loads after the page has painted.
  useEffect(() => {
    if (isAuthenticated) return
    const canvas = canvasRef.current, stage = stageRef.current
    if (!canvas || !stage) return
    const reduced = reduceMotion()
    let cancelled = false, raf = 0, visible = true
    let scene: SceneHandle<LoginInput> | null = null
    const onMove = (e: PointerEvent) => { sceneInput.current.mouseX = e.clientX / window.innerWidth - 0.5; sceneInput.current.mouseY = e.clientY / window.innerHeight - 0.5 }
    window.addEventListener('pointermove', onMove, { passive: true })
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(stage)
    const logo = new Image(); logo.src = dramaIcon
    const frame = (now: number) => {
      if (scene && visible && canvas.offsetParent !== null) scene.render(now, sceneInput.current)
      if (!reduced && !cancelled) raf = requestAnimationFrame(frame)
    }
    const once = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) }
    import('./login/login3d').then((m) => {
      if (cancelled) return
      try { scene = m.createLoginScene(canvas, reduced, logo) } catch { setNo3d(true); return }
      raf = requestAnimationFrame(frame)
      if (reduced) { redraw.current = once; window.addEventListener('resize', once); logo.addEventListener('load', once) }
    }).catch(() => setNo3d(true))
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      redraw.current = () => {}
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', once)
      io.disconnect()
      scene?.dispose()
    }
  }, [isAuthenticated])

  if (isAuthenticated) return <Navigate to={isInactive ? '/account-inactive' : '/app'} replace />

  const destination = (location.state as { from?: string } | null)?.from ?? '/app'

  const clearError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handlePasswordLogin = async (event: FormEvent) => {
    event.preventDefault()
    const errs: Record<string, string> = {}
    if (identifier.trim().length < 3) {
      errs.identifier = 'Enter your email or username.'
    }
    if (password.length < 1) {
      errs.password = 'Enter your password.'
    }
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      setToast(Object.values(errs)[0])
      return
    }

    setLoading(true)
    setToast(null)
    setFieldErrors({})
    try {
      const authData = await api.auth.login({
        identifier: identifier.trim(),
        password,
      })
      login(authData)
      if (authData.user?.status === 'INACTIVE') {
        navigate('/account-inactive', { replace: true })
      } else {
        navigate(destination, { replace: true })
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login failed. Please check your credentials.'
      setToast(msg)
      if (/credential|password|match/i.test(msg)) {
        setFieldErrors({ password: msg })
      } else if (/user|identifier/i.test(msg)) {
        setFieldErrors({ identifier: msg })
      } else {
        setFieldErrors({ password: msg })
      }
    } finally {
      setLoading(false)
    }
  }

  const handleOtpLogin = (event: FormEvent) => {
    event.preventDefault()
    if (!otpSent) {
      if (phone.length !== 10) {
        setFieldErrors({ phone: 'Enter a valid 10-digit mobile number.' })
        setToast('Enter a valid 10-digit mobile number.')
        return
      }
      setOtpSent(true)
      setFieldErrors({})
      setToast(null)
      return
    }
    if (otp.length !== 6) {
      setFieldErrors({ otp: 'Enter the 6-digit OTP.' })
      setToast('Enter the 6-digit OTP.')
      return
    }
    login(phone)
    navigate(destination, { replace: true })
  }

  const switchMode = () => {
    setMode(mode === 'password' ? 'otp' : 'password')
    setOtpSent(false)
    setOtp('')
    setFieldErrors({})
    setToast(null)
  }

  const handleDemoSocialLogin = () => {
    login()
    navigate(destination, { replace: true })
  }

  const checkCaps = (event: ReactKeyboardEvent<HTMLInputElement>) => setCapsOn(event.getModifierState?.('CapsLock') ?? false)
  const onFieldFocus = (f: LoginFocus) => () => setFocus(f)
  const onFieldBlur = () => { setFocus(null); setCapsOn(false) }
  const fieldClass = (key: string) => 'field' + (fieldErrors[key] ? ' bad' : '')
  const describedBy = (key: string, extra?: string) => [fieldErrors[key] ? 'err-' + key : '', extra ?? ''].filter(Boolean).join(' ') || undefined

  return (
    <div className="lg-root">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <div className="lg">
        <IconSprite />
        <div className="blobs" aria-hidden="true"><i /><i /><i /></div>

        <main className="shell">
          {/* ================= LEFT: 3D panel ================= */}
          <section className="stage" aria-label="What is waiting for you on Drama.Money" ref={stageRef}>
            <div className="stage-bg" aria-hidden="true"><i /><i /><i /><i /></div>

            <div className="stage-copy">
              <Rise className="brand-m"><Brand to="/" /></Rise>
              <Rise><span className="tag"><b>Jobs &amp; skills in Telugu</b><span lang="te">ఉద్యోగాలు · స్కిల్స్</span></span></Rise>
              <Rise delay={90}><h1>Watch, learn and <span className="gt">earn in Telugu.</span></h1></Rise>
              <Rise delay={170}><p className="lede">Log in to watch short videos on jobs, interviews, exams and skills, share what you know, and get paid for every video our team approves.</p></Rise>
              <Rise delay={250}>
                <ul className="waiting">
                  {waiting.map((w) => (
                    <li key={w.title}><span className={'ic ' + w.tone}><Icon name={w.icon} /></span><span><strong>{w.title}</strong><small>{w.text}</small></span></li>
                  ))}
                </ul>
              </Rise>
            </div>

            <div className="stage-3d" aria-hidden="true">
              {no3d ? <img className="still" src={dramaIcon} alt="" /> : <canvas ref={canvasRef} />}
              <span className="note n1"><span className="ic g"><Icon name="check" /></span><span><strong>Video approved</strong>by our team</span></span>
              <span className="note n2"><span className="ic s"><Icon name="wallet" /></span><span><strong>+ ₹35</strong>added to wallet</span></span>
              <span className={'peek' + (focus === 'password' && !showPassword ? ' on' : '')}><Icon name="eyeoff" />Looking away while you type</span>
            </div>
          </section>

          {/* ================= RIGHT: form ================= */}
          <section className="side">
            <div className="card">
              <Rise className="brand"><Brand to="/" /></Rise>
              {alternateLoginEnabled && mode === 'otp' && (
                <Rise>
                  <button type="button" onClick={switchMode} className="back"><Icon name="back" />Back to password login</button>
                </Rise>
              )}

              <Rise delay={60}>
                <h2>{mode === 'password' ? 'Welcome back' : 'Log in with mobile OTP'}</h2>
                <p className="sub">{mode === 'password' ? 'Log in with your email or username to keep watching, uploading and earning.' : 'We will send a one-time code to your number.'}</p>
              </Rise>

              <Rise delay={140}>
                {mode === 'password' ? (
                  <form onSubmit={handlePasswordLogin} noValidate className="form">
                    <div className={fieldClass('identifier')}>
                      <label htmlFor="login-identifier">Email address or username</label>
                      <span className="box">
                        <Icon name="user" />
                        <input id="login-identifier" value={identifier} onChange={(event) => { setIdentifier(event.target.value); clearError('identifier') }} onFocus={onFieldFocus('id')} onBlur={onFieldBlur} autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="you@example.com or username" aria-invalid={!!fieldErrors.identifier} aria-describedby={describedBy('identifier')} />
                      </span>
                      <FieldError id="err-identifier" text={fieldErrors.identifier} />
                    </div>
                    <div className={fieldClass('password')}>
                      <span className="row"><label htmlFor="login-password">Password</label><Link to="/forgot-password" className="link">Forgot password?</Link></span>
                      <span className="box">
                        <Icon name="lock" />
                        <input id="login-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => { setPassword(event.target.value); clearError('password') }} onFocus={onFieldFocus('password')} onBlur={onFieldBlur} onKeyDown={checkCaps} onKeyUp={checkCaps} autoComplete="current-password" placeholder="Enter your password" aria-invalid={!!fieldErrors.password} aria-describedby={describedBy('password', capsOn ? 'caps-note' : undefined)} />
                        <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="eye"><Icon name={showPassword ? 'eyeoff' : 'eye'} /><span>{showPassword ? 'Hide' : 'Show'}</span></button>
                      </span>
                      {capsOn && <span id="caps-note" className="hint"><Icon name="caps" />Caps Lock is on</span>}
                      <FieldError id="err-password" text={fieldErrors.password} />
                    </div>
                    <button type="submit" disabled={loading} aria-busy={loading} className="btn go">
                      {loading ? <><span className="spin" aria-hidden="true" />Logging in...</> : <>Log in<span className="arr"><Icon name="arrow" /></span></>}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleOtpLogin} noValidate className="form">
                    <div className={fieldClass('phone')}>
                      <label htmlFor="login-phone">Mobile number</label>
                      <span className="box">
                        <span className="cc">+91</span>
                        <input id="login-phone" inputMode="numeric" autoComplete="tel-national" value={phone} disabled={otpSent} onChange={(event) => { setPhone(event.target.value.replace(/\D/g, '').slice(0, 10)); clearError('phone') }} onFocus={onFieldFocus('id')} onBlur={onFieldBlur} placeholder="10-digit number" aria-invalid={!!fieldErrors.phone} aria-describedby={describedBy('phone')} />
                      </span>
                      <FieldError id="err-phone" text={fieldErrors.phone} />
                    </div>
                    {otpSent && (
                      <div className={fieldClass('otp')}>
                        <label htmlFor="login-otp">6-digit OTP</label>
                        <span className="box"><input id="login-otp" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(event) => { setOtp(event.target.value.replace(/\D/g, '').slice(0, 6)); clearError('otp') }} onFocus={onFieldFocus('password')} onBlur={onFieldBlur} placeholder="• • • • • •" className="otp" aria-invalid={!!fieldErrors.otp} aria-describedby={describedBy('otp')} /></span>
                        <FieldError id="err-otp" text={fieldErrors.otp} />
                      </div>
                    )}
                    <button type="submit" className="btn go">{otpSent ? 'Verify & log in' : 'Send OTP'}<span className="arr"><Icon name="arrow" /></span></button>
                  </form>
                )}
              </Rise>

              {alternateLoginEnabled && mode === 'password' && (
                <Rise delay={200}>
                  <div className="or"><span>or continue with</span></div>
                  <div className="socials">
                    <button type="button" onClick={handleDemoSocialLogin} className="btn line"><span className="soc">G</span>Google</button>
                    <button type="button" onClick={handleDemoSocialLogin} className="btn line"><span className="soc dark">f</span>Facebook</button>
                  </div>
                  <button type="button" onClick={switchMode} className="alt">Use mobile number &amp; OTP instead <Icon name="arrow" /></button>
                </Rise>
              )}

              <Rise delay={220}>
                <div className="or"><span>New to Drama.Money?</span></div>
                <Link to="/register" className="btn line">Create a free account</Link>
                <ul className="meta">
                  <li><Icon name="check" />Free to join</li><li><Icon name="check" />Ages 18–24</li><li><Icon name="check" />Telangana &amp; AP</li>
                </ul>
                <div className="home-wrap"><Link to="/" className="home"><Icon name="back" />Back to home</Link></div>
              </Rise>
            </div>

            <footer className="foot">
              <span>© 2026 Drama.Money</span>
              <Link to="/privacy">Privacy policy</Link>
            </footer>
          </section>
        </main>
      </div>
    </div>
  )
}
