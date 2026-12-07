import { useCallback, useEffect, useRef, useState } from 'react'
import dramaIcon from '../assets/dramaIcon.png'
import dramaLogo from '../assets/drama-logo.png'
import { createCinematicIntroScene, INTRO_TOTAL_SECONDS } from './intro/introScene3D'
import type { IntroController } from './intro/introScene3D'

interface SceneMeta {
  id: number
  start: number
  end: number
  label: string
  eyebrow: string
  headline: string
  subline: string
  note: string
}

const SCENES: SceneMeta[] = [
  {
    id: 1,
    start: 0,
    end: 2.8,
    label: 'Watch',
    eyebrow: 'STEP 1 OF 3',
    headline: 'Learn something useful.',
    subline: 'Watch short Telugu videos about jobs, interviews, exams and practical skills.',
    note: 'Made for quick, focused learning',
  },
  {
    id: 2,
    start: 2.8,
    end: 5.6,
    label: 'Share',
    eyebrow: 'STEP 2 OF 3',
    headline: 'Share what you know.',
    subline: 'Record a clear tip, upload it in minutes and help another learner move forward.',
    note: 'Simple upload and transparent review',
  },
  {
    id: 3,
    start: 5.6,
    end: 8.4,
    label: 'Earn',
    eyebrow: 'STEP 3 OF 3',
    headline: 'Grow with your content.',
    subline: 'Useful videos that pass review can unlock creator rewards and genuine engagement.',
    note: 'Eligibility and review rules always apply',
  },
  {
    id: 4,
    start: 8.4,
    end: 10.8,
    label: 'Start',
    eyebrow: 'YOUR FEED, WITH A PURPOSE',
    headline: 'Turn every scroll into progress.',
    subline: 'Discover useful Telugu reels, follow creators you trust and share skills of your own.',
    note: 'Jobs · Skills · Real creators',
  },
  {
    id: 5,
    start: 10.8,
    end: INTRO_TOTAL_SECONDS,
    label: 'Launch',
    eyebrow: '',
    headline: '',
    subline: '',
    note: '',
  },
]

interface CinematicIntroProps {
  onRevealSite: () => void
  onFinish: () => void
}

function getSceneIndex(t: number) {
  const idx = SCENES.findIndex((s) => t >= s.start && t < s.end)
  return idx >= 0 ? idx : SCENES.length - 1
}

export default function CinematicIntro({ onRevealSite, onFinish }: CinematicIntroProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<IntroController | null>(null)
  const barRefs = useRef<(HTMLSpanElement | null)[]>([])
  const elapsedRef = useRef(0)
  const completedRef = useRef(false)
  const revealedRef = useRef(false)

  const [sceneIdx, setSceneIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [webglReady, setWebglReady] = useState(true)

  const updateProgressBars = useCallback((t: number) => {
    for (let i = 0; i < 4; i++) {
      const el = barRefs.current[i]
      if (!el) continue
      const s = SCENES[i]
      const fill = Math.min(1, Math.max(0, (t - s.start) / (s.end - s.start)))
      el.style.transform = `scaleX(${fill})`
    }
  }, [])

  const finishIntro = useCallback(() => {
    if (completedRef.current) return
    completedRef.current = true
    if (!revealedRef.current) {
      revealedRef.current = true
      onRevealSite()
    }
    setExiting(true)
    window.setTimeout(() => {
      onFinish()
    }, 420)
  }, [onFinish, onRevealSite])

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        finishIntro()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [finishIntro])

  useEffect(() => {
    const host = stageRef.current
    if (!host) return

    const controller = createCinematicIntroScene(host)
    if (!controller) {
      setWebglReady(false)
      onRevealSite()
      revealedRef.current = true
      const timer = window.setTimeout(finishIntro, 1800)
      return () => window.clearTimeout(timer)
    }

    controllerRef.current = controller
    const handleResize = () => {
      const rect = host.getBoundingClientRect()
      controller.resize(rect.width, rect.height)
      controller.renderAt(elapsedRef.current)
    }
    const resizeObserver = new ResizeObserver(handleResize)
    resizeObserver.observe(host)
    handleResize()

    return () => {
      resizeObserver.disconnect()
      controller.dispose()
      controllerRef.current = null
    }
  }, [finishIntro, onRevealSite])

  useEffect(() => {
    if (!webglReady) return
    let rafId = 0
    let lastTs = performance.now()
    let currentIdx = getSceneIndex(elapsedRef.current)

    const tick = (now: number) => {
      if (completedRef.current) return
      rafId = window.requestAnimationFrame(tick)

      // Advance at exact wall-clock speed (ignore >250ms background tab jumps, never slow-motion clamp!)
      const rawDt = Math.max(0, (now - lastTs) / 1000)
      const dt = rawDt > 0.25 ? 0.016 : rawDt
      lastTs = now

      if (!paused && !document.hidden) {
        elapsedRef.current = Math.min(INTRO_TOTAL_SECONDS, elapsedRef.current + dt)
      }

      const t = elapsedRef.current
      controllerRef.current?.renderAt(t)
      updateProgressBars(t)

      const nextIdx = getSceneIndex(t)
      if (nextIdx !== currentIdx) {
        currentIdx = nextIdx
        setSceneIdx(nextIdx)
      }

      // Mount LandingPage quietly right as Scene 5 begins so there is zero frame drop at reveal
      if (t >= 10.8 && !revealedRef.current) {
        revealedRef.current = true
        onRevealSite()
      }

      if (t >= INTRO_TOTAL_SECONDS - 0.15) {
        finishIntro()
      }
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [paused, webglReady, finishIntro, onRevealSite, updateProgressBars])

  const jumpToScene = (startSeconds: number) => {
    elapsedRef.current = startSeconds
    updateProgressBars(startSeconds)
    setSceneIdx(getSceneIndex(startSeconds))
    controllerRef.current?.renderAt(startSeconds)
  }

  const activeScene = SCENES[sceneIdx] ?? SCENES[0]
  const isScene4 = sceneIdx === 3
  const isScene5 = sceneIdx === 4
  const showSideCopy = webglReady && (sceneIdx === 0 || sceneIdx === 1 || sceneIdx === 2)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="A short introduction to Drama Money"
      style={{ opacity: exiting ? 0 : isScene5 ? 0.15 : 1 }}
      className="fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden bg-[#F7F3EA] text-[#22352B] transition-opacity duration-400 ease-out select-none"
    >
      {/* 3D WebGL Canvas Stage */}
      <div ref={stageRef} className="absolute inset-0 size-full" />

      {/* Soft daylight layers keep the canvas dimensional without making it feel like a dark trailer. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(255,252,245,0.88)_0%,rgba(255,252,245,0.28)_44%,transparent_68%)] max-sm:bg-[linear-gradient(180deg,rgba(255,252,245,0.16)_0%,transparent_48%,rgba(255,252,245,0.9)_76%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-1/3 size-72 rounded-full bg-[#F4B9A9]/20 blur-3xl" />

      {/* Fallback when WebGL is unavailable */}
      {!webglReady && (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_center,#FFFDF8_0%,#EDE4D7_78%)] p-6 text-center">
          <div className="max-w-md space-y-5">
            <div className="mx-auto inline-flex rounded-3xl bg-[#FBFAF6] px-6 py-4 shadow-2xl">
              <img src={dramaLogo} alt="Drama Money" className="h-10 w-auto object-contain" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#22352B] sm:text-4xl">
              Watch. Share. Grow.
            </h1>
            <p className="text-sm text-[#586B61]">
              Useful Telugu videos for learning and creating.
            </p>
          </div>
        </div>
      )}

      {/* Quiet product header */}
      <header className="relative z-20 flex items-center justify-between gap-3 px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#24372C]/10 bg-white/80 px-3 py-1.5 shadow-[0_10px_30px_rgba(48,55,46,0.08)] backdrop-blur-xl">
            <img src={dramaIcon} alt="" className="size-5 rounded-md object-contain" />
            <span className="text-xs font-bold tracking-wide text-[#24372C]">DRAMA MONEY</span>
          </span>
        </div>

        <button
          type="button"
          onClick={finishIntro}
          className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#24372C]/12 bg-white/80 px-4 py-2 text-xs font-bold tracking-wide text-[#24372C] shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white active:scale-95"
        >
          <span>Skip Intro</span>
          <svg
            className="size-3.5 transition-transform group-hover:translate-x-0.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </header>

      {/* One reading path: message on the left, the matching 3D demonstration on the right. */}
      <div className="pointer-events-none relative z-10 flex flex-1 items-end justify-center px-5 pb-5 sm:items-center sm:justify-start sm:px-10 lg:px-16">
        {showSideCopy && (
          <div
            key={activeScene.id}
            className="max-w-sm rounded-[1.75rem] border border-[#24372C]/10 bg-[#FFFDF8]/88 p-5 text-center shadow-[0_24px_70px_rgba(67,63,49,0.13)] backdrop-blur-xl sm:max-w-md sm:p-7 sm:text-left"
          >
            <div className="flex items-center justify-center gap-3 sm:justify-start">
              <span className="grid size-9 place-items-center rounded-full bg-[#E98E76] text-sm font-black text-white shadow-[0_8px_20px_rgba(205,102,78,0.24)]">{activeScene.id}</span>
              <p className="text-[10px] font-bold tracking-[0.2em] text-[#6B7D72]">{activeScene.eyebrow}</p>
            </div>
            <h2 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-[#22352B] sm:text-4xl">
              {activeScene.headline}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#586B61] sm:text-base">
              {activeScene.subline}
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#EEF2EC] px-3 py-1.5 text-[10px] font-bold text-[#516A5B]">
              <span className="size-1.5 rounded-full bg-[#E98E76]" />
              {activeScene.note}
            </p>
          </div>
        )}

        {webglReady && isScene4 && (
          <div key={activeScene.id} className="w-full max-w-md pb-1 text-center sm:text-left lg:max-w-lg">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#24372C]/10 bg-white/75 px-3.5 py-1.5 text-[10px] font-black tracking-[0.18em] text-[#587064] shadow-sm backdrop-blur-xl">
              <span className="size-1.5 rounded-full bg-[linear-gradient(135deg,#F59A70,#D86F8B,#7D67C7)]" />
              {activeScene.eyebrow}
            </span>
            <h1 className="mt-5 text-[2.65rem] font-black leading-[0.98] tracking-[-0.045em] text-[#1E3328] sm:text-6xl lg:text-7xl">
              Turn every scroll into <span className="bg-[linear-gradient(110deg,#D66A50,#B65078,#6D5DB4)] bg-clip-text text-transparent">progress.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-md text-sm font-medium leading-relaxed text-[#596C62] sm:mx-0 sm:text-base">
              {activeScene.subline}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
              {['Career reels', 'Telugu creators', 'Useful skills'].map((item) => (
                <span key={item} className="rounded-full border border-[#24372C]/10 bg-white/70 px-3 py-1.5 text-[10px] font-bold text-[#3D584A] backdrop-blur-xl">{item}</span>
              ))}
            </div>
            <div className="pointer-events-auto mt-7 flex flex-wrap justify-center gap-3 sm:justify-start">
              <button type="button" onClick={finishIntro} className="group inline-flex items-center gap-2 rounded-full bg-[#203B2C] px-6 py-3 text-sm font-extrabold text-white shadow-[0_16px_35px_rgba(32,59,44,0.24)] transition hover:-translate-y-0.5 hover:bg-[#2C503C]">
                Explore Drama Money
                <svg className="size-4 transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
              <button type="button" onClick={() => jumpToScene(0)} className="rounded-full border border-[#24372C]/12 bg-white/75 px-5 py-3 text-sm font-bold text-[#294638] backdrop-blur-xl transition hover:bg-white">Replay</button>
            </div>
          </div>
        )}
      </div>

      {/* Clear, clickable chapter progress */}
      <footer className="relative z-20 mx-auto flex w-full max-w-3xl flex-col items-center gap-3 px-4 pb-5 sm:pb-7">
        <div className="flex w-full items-center gap-2 rounded-2xl border border-[#24372C]/10 bg-[#FFFDF8]/88 p-2 shadow-[0_16px_50px_rgba(67,63,49,0.11)] backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play intro' : 'Pause intro'}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-xl bg-[#E9E1D4] text-[#24372C] transition hover:bg-[#DED3C3]"
          >
            {paused ? (
              <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
            ) : (
              <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            )}
          </button>

          <div className="grid flex-1 grid-cols-4 gap-1.5">
            {SCENES.slice(0, 4).map((scene, idx) => {
              const isActive = sceneIdx === idx
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => jumpToScene(scene.start + 0.05)}
                  className="group flex cursor-pointer flex-col gap-1 text-left"
                >
                  <span className="h-1 w-full overflow-hidden rounded-full bg-[#24372C]/10">
                    <span
                      ref={(node) => {
                        barRefs.current[idx] = node
                      }}
                      style={{ transform: 'scaleX(0)' }}
                      className={`block h-full origin-left will-change-transform rounded-full ${
                        isActive ? 'bg-[#E98E76]' : 'bg-[#789181]'
                      }`}
                    />
                  </span>
                  <span
                    className={`truncate text-[10px] font-semibold transition-colors ${
                      isActive ? 'text-[#24372C]' : 'text-[#24372C]/45 group-hover:text-[#24372C]/75'
                    }`}
                  >
                    {scene.id}. {scene.label}
                  </span>
                </button>
              )
            })}
          </div>

          {!isScene4 && (
            <button
              type="button"
              onClick={finishIntro}
              className="hidden shrink-0 cursor-pointer rounded-xl bg-[#24372C] px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#355343] sm:inline-flex"
            >
              Enter Site
            </button>
          )}
        </div>
      </footer>
    </div>
  )
}
