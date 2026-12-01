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
}

const SCENES: SceneMeta[] = [
  {
    id: 1,
    start: 0,
    end: 2.8,
    label: 'Reels',
    eyebrow: '01 · SOCIAL REELS EXPERIENCE',
    headline: 'Watch. Scroll. Discover.',
    subline: 'Short-form Telugu reels on jobs, interviews, exams & everyday career skills.',
  },
  {
    id: 2,
    start: 2.8,
    end: 5.6,
    label: 'Create',
    eyebrow: '02 · CONTENT CREATION',
    headline: 'Create content. Upload reels.',
    subline: 'Record what you know, publish in seconds, and grow with real community engagement.',
  },
  {
    id: 3,
    start: 5.6,
    end: 8.4,
    label: 'Earn',
    eyebrow: '03 · CREATOR OPPORTUNITY',
    headline: 'Get rewarded for eligible reels.',
    subline: 'Approved videos and genuine viewer engagement unlock creator earnings via UPI.',
  },
  {
    id: 4,
    start: 8.4,
    end: 10.8,
    label: 'Brand',
    eyebrow: '04 · DRAMA MONEY',
    headline: 'Create. Upload. Earn.',
    subline: 'Your Content. Your Creativity. Your Opportunity.',
  },
  {
    id: 5,
    start: 10.8,
    end: INTRO_TOTAL_SECONDS,
    label: 'Launch',
    eyebrow: '',
    headline: '',
    subline: '',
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
  const [qualityLabel, setQualityLabel] = useState('Adaptive 3D')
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
    setQualityLabel(controller.profile.label)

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
      aria-label="Drama Money 3D Interactive Introduction"
      style={{ opacity: exiting ? 0 : isScene5 ? 0.15 : 1 }}
      className="fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden bg-[#060D09] text-[#F4F1EA] transition-opacity duration-400 ease-out select-none"
    >
      {/* 3D WebGL Canvas Stage */}
      <div ref={stageRef} className="absolute inset-0 size-full" />

      {/* Fallback when WebGL is unavailable */}
      {!webglReady && (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_center,#1C3326_0%,#060D09_75%)] p-6 text-center">
          <div className="max-w-md space-y-5">
            <div className="mx-auto inline-flex rounded-3xl bg-[#FBFAF6] px-6 py-4 shadow-2xl">
              <img src={dramaLogo} alt="Drama Money" className="h-10 w-auto object-contain" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Create. Upload. Earn.
            </h1>
            <p className="text-sm text-[#B9CDBE]">
              Your Content. Your Creativity. Your Opportunity.
            </p>
          </div>
        </div>
      )}

      {/* Top Cinema Header */}
      <header className="relative z-20 flex items-center justify-between gap-3 px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0A130E]/85 px-3 py-1.5">
            <img src={dramaIcon} alt="" className="size-5 rounded-md object-contain" />
            <span className="text-xs font-bold tracking-wide text-[#F4F1EA]">DRAMA MONEY</span>
          </span>
          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/25 bg-[#091F14]/85 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-emerald-200 sm:inline-flex">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            {qualityLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={finishIntro}
          className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-[#122018]/90 px-4 py-2 text-xs font-bold tracking-wide text-white transition hover:border-white/50 hover:bg-[#1E3528] active:scale-95"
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

      {/* Center / Edge Kinetic Story Typography */}
      <div className="pointer-events-none relative z-10 flex flex-1 items-end justify-center px-5 pb-4 sm:items-center sm:justify-start sm:px-10 lg:px-16">
        {showSideCopy && (
          <div
            key={activeScene.id}
            className="max-w-xs rounded-2xl border border-white/15 bg-[#0A140F]/88 p-4 text-center shadow-2xl sm:max-w-sm sm:rounded-3xl sm:p-6 sm:text-left"
          >
            <p className="text-[10px] font-bold tracking-[0.2em] text-[#B9CDBE]">
              {activeScene.eyebrow}
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
              {activeScene.headline}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#E6E0D5]/85 sm:text-sm">
              {activeScene.subline}
            </p>
            {sceneIdx === 2 && (
              <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-200">
                Subject to content approval · No guaranteed payouts
              </p>
            )}
          </div>
        )}

        {webglReady && isScene4 && (
          <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
            <div className="mb-5 rounded-[1.75rem] border border-white/25 bg-[#FBFAF6] px-6 py-4 shadow-2xl sm:px-8 sm:py-5">
              <img
                src={dramaLogo}
                alt="Drama Money"
                className="h-11 w-auto object-contain sm:h-14"
              />
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-[#B9CDBE]/30 bg-[#0A140F]/85 px-3.5 py-1 text-[10px] font-bold tracking-[0.22em] text-[#B9CDBE]">
              CREATE CONTENT · UPLOAD REELS · GET REWARDED
            </span>

            <h1 className="mt-4 text-3xl font-black tracking-tight text-white drop-shadow-xl sm:text-5xl lg:text-6xl">
              Create. Upload.{' '}
              <span className="bg-[linear-gradient(120deg,#E6E0D5,#6EE7B7)] bg-clip-text text-transparent">
                Earn.
              </span>
            </h1>

            <p className="mt-3 max-w-lg text-sm font-medium text-[#E6E0D5]/90 drop-shadow sm:text-lg">
              Your Content. Your Creativity. Your Opportunity.
            </p>
          </div>
        )}
      </div>

      {/* Bottom Cinema Timeline & Controls */}
      <footer className="relative z-20 mx-auto flex w-full max-w-3xl flex-col items-center gap-3 px-4 pb-5 sm:pb-7">
        <div className="flex w-full items-center gap-2 rounded-2xl border border-white/15 bg-[#0A140F]/88 p-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play intro' : 'Pause intro'}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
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
                  <span className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                    <span
                      ref={(node) => {
                        barRefs.current[idx] = node
                      }}
                      style={{ transform: 'scaleX(0)' }}
                      className={`block h-full origin-left will-change-transform rounded-full ${
                        isActive ? 'bg-[#6EE7B7]' : 'bg-[#E6E0D5]'
                      }`}
                    />
                  </span>
                  <span
                    className={`truncate text-[10px] font-semibold transition-colors ${
                      isActive ? 'text-white' : 'text-white/55 group-hover:text-white/85'
                    }`}
                  >
                    {scene.id}. {scene.label}
                  </span>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={finishIntro}
            className="hidden shrink-0 cursor-pointer rounded-xl bg-[#E6E0D5] px-3 py-1.5 text-[11px] font-extrabold text-[#17241D] transition hover:bg-white sm:inline-flex"
          >
            Enter Site
          </button>
        </div>
      </footer>
    </div>
  )
}
