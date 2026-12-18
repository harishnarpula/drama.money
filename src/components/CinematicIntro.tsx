import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import dramaIconHiRes from '../assets/dramaIcon@3x.png'
import wordmarkLight from '../assets/drama-wordmark-light.png'
import { createCinematicIntroScene, easeOut, INTRO_CHAPTERS, INTRO_TOTAL_SECONDS, seg } from './intro/introScene3D'
import type { IntroController } from './intro/introScene3D'
import './CinematicIntro.css'

interface CinematicIntroProps {
  /** Mount the landing page underneath (called as the brand screen starts). */
  onRevealSite: () => void
  /** Close the intro. */
  onFinish: () => void
}

const T_END = INTRO_TOTAL_SECONDS
const BRAND_AT = 12.75

/* Each copy panel shows between its start and end second. */
const PANELS: Array<{ a: number; b: number }> = [
  { a: 2.15, b: 4.55 },
  { a: 4.75, b: 7.5 },
  { a: 7.7, b: 10.5 },
  { a: 10.75, b: 12.5 },
]

/* Pop-ups: text, left %, top %, start second, light style. On phones they move under the copy. */
const POPS: Array<[string, number, number, number, boolean]> = [
  ['+₹40 earned', 58, 22, 2.7, false],
  ['2.4K', 88, 30, 3.0, true],
  ['New follower', 62, 74, 3.35, true],
  ['+₹25 earned', 86, 64, 3.7, false],
  ['+₹50 approved', 60, 24, 8.3, false],
  ['1.2K', 88, 40, 8.8, true],
  ['Bonus unlocked', 64, 76, 9.4, false],
]

const TOPICS = ['Interview tips', 'Govt exams', 'Resume', 'Excel & SQL', 'Private jobs', 'Freshers']
const PROMISES = ['Free to join', 'Real people, real skills', 'No movies, politics or ads', 'Safe and reviewed']

const Tick = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)
const Heart = () => (
  <svg viewBox="0 0 24 24" fill="#ff5e7e" aria-hidden="true">
    <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" />
  </svg>
)
const Rupee = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M9 8h6M9 11h6M13 11c0 3-2 4-4 4l5 4" />
  </svg>
)
const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function CinematicIntro({ onRevealSite, onFinish }: CinematicIntroProps) {
  const navigate = useNavigate()
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const brandRef = useRef<HTMLElement>(null)
  const sweepRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const panelRefs = useRef<(HTMLElement | null)[]>([])
  const barRefs = useRef<(HTMLElement | null)[]>([])
  const popRefs = useRef<(HTMLDivElement | null)[]>([])

  const timeRef = useRef(prefersReducedMotion() ? T_END : 0)
  const pausedRef = useRef(false)
  const revealedRef = useRef(false)
  const endedRef = useRef(false)
  const finishedRef = useRef(false)
  const callbacks = useRef({ onRevealSite, onFinish })
  callbacks.current = { onRevealSite, onFinish }

  const [paused, setPaused] = useState(false)
  const [ended, setEnded] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [noWebGL, setNoWebGL] = useState(false)

  const reveal = useCallback(() => {
    if (revealedRef.current) return
    revealedRef.current = true
    callbacks.current.onRevealSite()
  }, [])

  /* Close the intro, then optionally go to another page. */
  const finish = useCallback(
    (to?: string) => {
      if (finishedRef.current) return
      finishedRef.current = true
      reveal()
      setExiting(true)
      window.setTimeout(() => {
        callbacks.current.onFinish()
        if (to) navigate(to)
      }, 400)
    },
    [navigate, reveal],
  )

  /* Skip jumps to the brand screen; once there, the same button enters the site. */
  const skip = useCallback(() => {
    if (endedRef.current) finish()
    else timeRef.current = T_END
  }, [finish])

  const replay = useCallback(() => {
    timeRef.current = 0
    endedRef.current = false
    setEnded(false)
    pausedRef.current = false
    setPaused(false)
  }, [])

  const togglePause = useCallback(() => {
    pausedRef.current = !pausedRef.current
    setPaused(pausedRef.current)
  }, [])

  /* The HTML layer: copy panels, story bars, gold sweep, ring flash and pop-ups, all from the clock. */
  const drawOverlay = useCallback((t: number) => {
    PANELS.forEach((p, i) => panelRefs.current[i]?.classList.toggle('di-on', t >= p.a && t < p.b))
    brandRef.current?.classList.toggle('di-on', t >= BRAND_AT)
    INTRO_CHAPTERS.forEach(([a, b], i) => {
      const bar = barRefs.current[i]
      if (bar) bar.style.transform = `scaleX(${seg(t, a, b)})`
    })
    const sweep = sweepRef.current
    if (sweep) {
      const s = seg(t, 0.15, 1.15)
      sweep.style.opacity = String(s > 0 && s < 1 ? Math.sin(s * Math.PI) : 0)
      sweep.style.transform = `scaleX(${easeOut(s)})`
    }
    const narrow = window.innerWidth / window.innerHeight < 1
    POPS.forEach(([, left, top, at], i) => {
      const el = popRefs.current[i]
      if (!el) return
      const k = seg(t, at, at + 1.5)
      el.style.left = (narrow ? (i % 2 ? 72 : 28) : left) + '%'
      el.style.top = (narrow ? (at < 5 ? 52 + (i % 4) * 9 : 54 + (i - 4) * 10) : top) + '%'
      el.style.opacity = String(k <= 0 || k >= 1 ? 0 : k < 0.18 ? k / 0.18 : k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1)
      el.style.transform = `translate(-50%,0) translateY(${-28 * k}px) scale(${0.5 + 0.5 * Math.min(1, k / 0.18)})`
    })
    const rx = narrow ? '50%' : '72%'
    const ry = narrow ? '66%' : '48%'
    for (const el of [ringRef.current, flashRef.current]) {
      el?.style.setProperty('--rx', rx)
      el?.style.setProperty('--ry', ry)
    }
    const ring = ringRef.current
    if (ring) {
      const r = seg(t, 1.15, 2.2)
      ring.style.opacity = String(r > 0 && r < 1 ? 1 - r : 0)
      ring.style.transform = `translate(-50%,-50%) scale(${0.15 + 4.3 * easeOut(r)})`
    }
    const flash = flashRef.current
    if (flash) {
      const f = seg(t, 1.2, 2)
      flash.style.opacity = String(f > 0 && f < 1 ? Math.sin(f * Math.PI) * (1 - f * 0.3) : 0)
    }
  }, [])

  /* Lock page scroll while the intro is open; Escape closes it. */
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [finish])

  /* Build the 3D scene once the Telugu font (bundled in assets/fonts) is ready (the reel cards and phone screen draw text). */
  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return
    let disposed = false
    let raf = 0
    let controller: IntroController | null = null
    let observer: ResizeObserver | null = null
    const reduce = prefersReducedMotion()

    const boot = () => {
      if (disposed) return
      controller = createCinematicIntroScene(canvas, dramaIconHiRes)
      if (!controller) {
        setNoWebGL(true)
        endedRef.current = true
        setEnded(true)
        reveal()
        drawOverlay(T_END)
        return
      }
      const fit = () => {
        if (!controller) return
        const rect = stage.getBoundingClientRect()
        controller.resize(rect.width, rect.height)
        const brand = brandRef.current
        if (brand) brand.style.top = controller.layoutBrand(brand.offsetHeight) + 'px'
      }
      fit()
      observer = new ResizeObserver(fit)
      observer.observe(stage)

      let last = performance.now()
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick)
        const dt = Math.min(0.1, (now - last) / 1000)
        last = now
        if (!pausedRef.current && !document.hidden && timeRef.current < T_END) {
          timeRef.current = Math.min(T_END, timeRef.current + dt)
        }
        const t = timeRef.current
        controller?.renderAt(t, reduce ? 0 : now / 1000)
        drawOverlay(t)
        if (t >= 12.6) reveal()
        if (t >= T_END && !endedRef.current) {
          endedRef.current = true
          setEnded(true)
        }
      }
      raf = requestAnimationFrame(tick)
    }

    const fontReady = document.fonts
      ? Promise.all([document.fonts.load('800 30px "Drama Telugu"', 'తెలుగు ₹ Aa'), document.fonts.load('400 17px "Drama Telugu"', 'తెలుగు Aa')])
      : Promise.resolve()
    Promise.race([fontReady, new Promise((r) => window.setTimeout(r, 1500))])
      .catch(() => undefined)
      .then(boot)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      observer?.disconnect()
      controller?.dispose()
    }
  }, [drawOverlay, reveal])

  const stageClass = 'di-stage' + (exiting ? ' di-exit' : '') + (noWebGL ? ' di-nogl' : '')

  return (
    <div ref={stageRef} role="dialog" aria-modal="true" aria-label="Welcome to Drama Money" className={stageClass}>
      <div className="di-glow di-g1" aria-hidden="true" />
      <div className="di-glow di-g2" aria-hidden="true" />
      <div className="di-glow di-g3" aria-hidden="true" />
      <div ref={flashRef} className="di-flash" aria-hidden="true" />
      <div ref={ringRef} className="di-ring" aria-hidden="true" />
      <canvas ref={canvasRef} className="di-canvas" aria-hidden="true" />
      <div aria-hidden="true">
        {POPS.map(([text, , , , light], i) => (
          <div key={text} ref={(el) => { popRefs.current[i] = el }} className={'di-pop' + (light ? ' di-light' : '')}>
            {light ? <Heart /> : <Rupee />}
            <span>{text}</span>
          </div>
        ))}
      </div>
      <div ref={sweepRef} className="di-sweep" aria-hidden="true" />

      <div className="di-copy" aria-hidden="true">
        <section ref={(el) => { panelRefs.current[0] = el }} className="di-pn">
          <p className="di-k">Watch · చూడు</p>
          <h2 className="di-h">1 నిమిషం వీడియోల్లో ఉద్యోగాలు, ఎగ్జామ్స్, స్కిల్స్.</h2>
          <p className="di-s">Short Telugu videos from real people. Free for everyone aged 18 to 24.</p>
          <div className="di-chips">{TOPICS.map((t) => <span key={t}>{t}</span>)}</div>
        </section>
        <section ref={(el) => { panelRefs.current[1] = el }} className="di-pn">
          <p className="di-k">Share · షేర్ చెయ్</p>
          <h2 className="di-h">నీకు తెలిసింది అందరికీ నేర్పించు.</h2>
          <p className="di-s">Record a tip, add a category, submit. AI checks it for safety, and a real person from our team makes the final call.</p>
        </section>
        <section ref={(el) => { panelRefs.current[2] = el }} className="di-pn">
          <p className="di-k">Earn · సంపాదించు</p>
          <h2 className="di-h">ప్రతి approved వీడియోకి ₹20 నుంచి ₹50.</h2>
          <p className="di-s">Extra bonus when 100 real viewers watch. Money goes straight to your UPI.</p>
        </section>
        <section ref={(el) => { panelRefs.current[3] = el }} className="di-pn">
          <p className="di-big">చూడు.<br />నేర్చుకో.<br /><b>ఎదుగు.</b></p>
          <div className="di-chips">{PROMISES.map((t) => <span key={t}><Tick />{t}</span>)}</div>
        </section>
      </div>

      <main ref={brandRef} className="di-brand">
        <img className="di-icon" src={dramaIconHiRes} alt="" />
        <h1 className="di-mark" style={{ '--di-wordmark': `url(${wordmarkLight})` } as CSSProperties}>
          <img src={wordmarkLight} alt="drama.money" />
        </h1>
        <p className="di-tag1">ఉద్యోగాలు, స్కిల్స్, మన తెలుగులో.</p>
        <p className="di-tag2">Learn free. Share what you know. Get paid for approved videos.</p>
        <div className="di-cta">
          <button type="button" className="di-btn di-go" onClick={() => finish('/register')}>
            మొదలుపెడదాం · Get started
            <Arrow />
          </button>
          <button type="button" className="di-btn di-ghost" onClick={() => finish('/login')}>
            Log in
          </button>
        </div>
      </main>

      <div className="di-top">
        <div className="di-segs" aria-hidden="true">
          {INTRO_CHAPTERS.map(([a, b], i) => (
            <i key={a} style={{ flex: b - a }}>
              <b ref={(el) => { barRefs.current[i] = el }} />
            </i>
          ))}
        </div>
        <div className="di-ctl">
          {!ended && (
            <button type="button" className="di-chip" onClick={togglePause} aria-label={paused ? 'Play intro' : 'Pause intro'}>
              {paused ? (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>
              )}
            </button>
          )}
          {!noWebGL && (
            <button type="button" className="di-chip" onClick={replay} aria-label="Replay intro">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
            </button>
          )}
          <button type="button" className="di-chip" onClick={skip}>
            {ended ? 'Explore site' : 'Skip'}
            <Arrow />
          </button>
        </div>
      </div>
      <div className="di-vig" aria-hidden="true" />
    </div>
  )
}
