import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/auth-context'
import { Brand } from '../components/AppShell'
import SiteFooter from '../components/SiteFooter'
import dramaIcon from '../assets/dramaIcon.png'
import dramaLogo from '../assets/drama-logo.png'
import { TOPICS, clamp, compact } from './landing/reelArt'
import type { ReelTopic } from './landing/reelArt'
import type { HeroInput, SceneHandle } from './landing/landing3d'
import './landing/LandingPage.css'

const CinematicIntro = lazy(() => import('../components/CinematicIntro'))

/*
  Drama.money landing page (Dec 2026 redesign).
  Light cream + green like the rest of the app. Two three.js scenes (landing/landing3d.ts) are loaded
  after the page paints: the hero phone, and the scroll-driven "How it works" phone.
  The topic reels are /public/videos/reel-*.mp4 (+ .webp posters), made from landing/reelArt.ts.
  Every style lives in landing/LandingPage.css under the .dl class.
*/

/* ---------- content ---------- */
const navLinks = [['videos', 'Videos'], ['how', 'How it works'], ['earn', 'Earn'], ['creators', 'Creators'], ['faq', 'FAQ']] as const

const categories = [['All', 'అన్నీ'], ['Private jobs', 'ఉద్యోగాలు'], ['Interview', 'ఇంటర్వ్యూ'], ['Skills', 'స్కిల్స్'], ['Govt exams', 'పరీక్షలు'], ['Resume', 'రెజ్యూమ్'], ['Freshers', 'ఫ్రెషర్స్']] as const

const chapters = [
  { tag: 'Sign up', title: 'Join in a minute with your mobile', text: 'Enter your mobile number and the OTP. Free for everyone aged 18–24 in Telangana and Andhra Pradesh.', points: ['One account per person', 'No KYC needed to start'] },
  { tag: 'Watch', title: 'Scroll videos that actually help', text: '1-minute Telugu videos on jobs, interviews, exams and skills. Like, comment, follow, share and save.', points: ['No movies, no politics', 'Fresh tips every day'] },
  { tag: 'Upload', title: 'Share what you know', text: 'Record 20 seconds to 3 minutes. Add a title, category and thumbnail. Your first upload makes you a creator.', points: ['Jobs and skills topics in Telugu', 'Up to 2 paid videos a day'] },
  { tag: 'Review', title: 'AI checks. People decide.', text: 'AI flags unsafe scenes, abuse, spam, copied videos and wrong categories in minutes. A real moderator makes the call. AI never approves, pays or blocks anyone.', points: [] },
  { tag: 'Earn', title: 'Get paid to your UPI', text: 'Plus a bonus when 100 real viewers watch it. Earnings wait 7 days after approval, then go to your UPI. KYC (PAN and bank or UPI) only before your first payout.', points: [] },
]

const notAllowed = ['Movies', 'Politics', 'Money tips', 'Medical advice', 'Ads', 'Live streams']

const rules = [['7 days', 'hold after approval, then paid to your UPI'], ['KYC', 'PAN + bank or UPI, only before first payout'], ['Bonus', 'when a video reaches 100 real viewers'], ['Real viewer', 'logged in, not you, watched 10 sec or 30%']]

// Sample comments carried over from the previous page. Replace with real ones before launch.
const comments: [string, string, string, 'c' | 'v', string, number, string, string][] = [
  ['Srikanth K', 'srikanth.hr', 'Warangal', 'c', 'I post one interview tip every day. When a video is rejected, the reason helps me make the next one better.', 248, '2d', 'HR round first question'],
  ['Anusha M', 'anusha.m', 'Vijayawada', 'v', 'The resume and walk-in videos helped me get my first interview call. Short and clear, in Telugu.', 196, '5d', 'Fresher resume format'],
  ['Lavanya P', 'lavanya.prep', 'Guntur', 'c', 'I share Group 2 polity notes in 60 seconds. Watching others also helps my own preparation.', 312, '1w', 'Group 2 Polity in 60 sec'],
  ['Naveen R', 'naveen.r', 'Hyderabad', 'v', 'No movies, no politics. Only useful videos. I open it every morning before going to college.', 154, '3d', 'Walk-in drives this week'],
  ['Ravi T', 'ravi.skills', 'Karimnagar', 'c', 'I teach Excel in simple Telugu in under two minutes. The live likes and comments keep me going.', 421, '4d', 'Excel VLOOKUP in Telugu'],
  ['Divya S', 'divya.career', 'Tirupati', 'c', 'Got my first payout to UPI after 7 days. KYC was asked only before payout, not before upload.', 287, '6d', 'Campus drive checklist'],
]

const faqs = [
  ['What is Drama.Money?', 'A free short-video app for young people in Telangana and Andhra Pradesh. Watch Telugu videos on jobs and skills, and upload your own videos to earn money.'],
  ['Who can join?', 'Anyone aged 18 to 24 from Telangana or Andhra Pradesh. Sign up with your mobile number and an OTP. One account per person.'],
  ['How much can I earn?', '₹20 to ₹50 for every approved video, based on its category, plus a bonus when 100 real viewers watch it. Up to 2 paid videos per day.'],
  ['When do I get paid?', 'Earnings wait 7 days after approval, then they are paid to your UPI. You need to finish KYC (PAN and bank or UPI) before your first payout, not before uploading.'],
  ['What videos are not allowed?', 'Movies, politics, stock or money tips, medical advice, ads and live streams. Only jobs and skills videos in Telugu, 20 seconds to 3 minutes long.'],
]

/* ---------- helpers ---------- */
const svgProps = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
const MenuIcon = () => <svg className="size-5" {...svgProps}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
const CloseIcon = () => <svg className="size-5" {...svgProps}><path d="M6 6l12 12M18 6 6 18" /></svg>

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Icon({ name }: { name: string }) {
  return <svg className="i" aria-hidden="true"><use href={'#dl-' + name} /></svg>
}

function IconSprite() {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <symbol id="dl-heart" viewBox="0 0 24 24"><path {...p} d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z" /></symbol>
      <symbol id="dl-cmt" viewBox="0 0 24 24"><path {...p} d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" /></symbol>
      <symbol id="dl-share" viewBox="0 0 24 24"><path {...p} d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" /></symbol>
      <symbol id="dl-play" viewBox="0 0 24 24"><path d="M7 4v16l13-8Z" fill="currentColor" /></symbol>
      <symbol id="dl-check" viewBox="0 0 24 24"><path {...p} d="m5 12 5 5L20 7" /></symbol>
      <symbol id="dl-arrow" viewBox="0 0 24 24"><path {...p} d="M5 12h14M13 6l6 6-6 6" /></symbol>
      <symbol id="dl-spark" viewBox="0 0 24 24"><path {...p} d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></symbol>
      <symbol id="dl-no" viewBox="0 0 24 24"><circle {...p} cx="12" cy="12" r="9" /><path {...p} d="m5.6 5.6 12.8 12.8" /></symbol>
      <symbol id="dl-plus" viewBox="0 0 24 24"><path {...p} d="M12 5v14M5 12h14" /></symbol>
      <symbol id="dl-menu" viewBox="0 0 24 24"><path {...p} d="M4 7h16M4 12h16M4 17h16" /></symbol>
      <symbol id="dl-close" viewBox="0 0 24 24"><path {...p} d="M6 6l12 12M18 6 6 18" /></symbol>
      <symbol id="dl-up" viewBox="0 0 24 24"><path {...p} d="m6 15 6-6 6 6" /></symbol>
    </svg>
  )
}

/* Muted looping reel that plays only while on screen. */
function ReelVideo({ reel, background }: { reel: ReelTopic; background?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (!v || reduceMotion()) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { v.muted = true; void v.play().catch(() => {}) } else v.pause()
    }, { threshold: 0.2 })
    io.observe(v)
    return () => io.disconnect()
  }, [reel.videoUrl])
  return <video ref={ref} key={reel.videoUrl} src={reel.videoUrl} poster={reel.posterUrl} muted loop playsInline preload="metadata" aria-hidden="true" style={background ? { background } : undefined} />
}

let introPlayedThisLoad = false

function shouldAutoPlayIntro() {
  if (typeof window === 'undefined') return false
  if (reduceMotion()) return false
  if (window.location.hash && window.location.hash.length > 1) return false
  if (new URLSearchParams(window.location.search).get('intro') === '1') return true
  return !introPlayedThisLoad
}

/* ---------- page ---------- */
export default function LandingPage() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [showIntro, setShowIntro] = useState(shouldAutoPlayIntro)
  const [siteMounted, setSiteMounted] = useState(() => !shouldAutoPlayIntro())
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState('')
  const [category, setCategory] = useState('All')
  const [featured, setFeatured] = useState(0)
  const [chapter, setChapter] = useState(0)
  const [no3d, setNo3d] = useState(false)
  const [videosPerWeek, setVideosPerWeek] = useState(5)
  const [rate, setRate] = useState(35)
  const [openFaq, setOpenFaq] = useState(0)
  const [previewReel, setPreviewReel] = useState<ReelTopic | null>(null)

  const heroRef = useRef<HTMLElement>(null)
  const heroCanvas = useRef<HTMLCanvasElement>(null)
  const storyCanvas = useRef<HTMLCanvasElement>(null)
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([])

  const handleRevealSite = useCallback(() => setSiteMounted(true), [])
  const handleIntroFinish = useCallback(() => {
    introPlayedThisLoad = true
    setSiteMounted(true)
    setShowIntro(false)
  }, [])

  const openReel = useCallback((reel: ReelTopic) => {
    if (isAuthenticated) { navigate('/app/reels'); return }
    setPreviewReel(reel)
  }, [isAuthenticated, navigate])

  // Header background + back-to-top button
  useEffect(() => {
    if (!siteMounted) return
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [siteMounted])

  // Highlight the menu link of the section on screen
  useEffect(() => {
    if (!siteMounted) return
    const observer = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) setActiveSection(e.target.id) }), { rootMargin: '-45% 0px -50% 0px' })
    navLinks.forEach(([id]) => { const el = document.getElementById(id); if (el) observer.observe(el) })
    return () => observer.disconnect()
  }, [siteMounted])

  // Close the reel preview on Escape
  useEffect(() => {
    if (!previewReel) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPreviewReel(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previewReel])

  // The two 3D scenes. three.js loads after the page has painted.
  useEffect(() => {
    if (!siteMounted) return
    const hero = heroRef.current, hc = heroCanvas.current, sc = storyCanvas.current
    if (!hero || !hc || !sc) return
    const reduced = reduceMotion()
    let cancelled = false, raf = 0, heroVis = true, storyVis = false, lastChapter = -1
    let heroScene: SceneHandle<HeroInput> | null = null
    let storyScene: SceneHandle<{ chapter: number; compact: boolean }> | null = null
    const mouse = { x: 0, y: 0 }
    const onMove = (e: PointerEvent) => { mouse.x = e.clientX / window.innerWidth - 0.5; mouse.y = e.clientY / window.innerHeight - 0.5 }
    hero.addEventListener('pointermove', onMove)
    const heroIO = new IntersectionObserver(([e]) => { heroVis = e.isIntersecting })
    const storyIO = new IntersectionObserver(([e]) => { storyVis = e.isIntersecting })
    heroIO.observe(hc); storyIO.observe(sc)
    const logo = new Image(); logo.src = dramaLogo

    const storyChapter = () => {
      const mid = window.innerHeight * (window.innerWidth < 940 ? 0.72 : 0.5)
      let cf = 0
      chapterRefs.current.forEach((el, i) => {
        if (!el) return
        const r = el.getBoundingClientRect()
        if (mid >= r.top) cf = i + clamp((mid - r.top) / r.height)
      })
      return clamp(cf - 0.5, 0, 4)
    }
    const frame = (now: number) => {
      if (heroScene && heroVis) {
        const r = hero.getBoundingClientRect()
        heroScene.render(now, { mouseX: mouse.x, mouseY: mouse.y, scroll: clamp(-r.top / r.height) })
      }
      if (storyScene && storyVis) {
        const cf = storyChapter()
        storyScene.render(now, { chapter: cf, compact: window.innerWidth < 940 })
        const ci = Math.round(cf)
        if (ci !== lastChapter) { lastChapter = ci; setChapter(ci) }
      }
      if (!reduced && !cancelled) raf = requestAnimationFrame(frame)
    }
    const onScrollReduced = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) }

    import('./landing/landing3d').then((m) => {
      if (cancelled) return
      try {
        heroScene = m.createHeroScene(hc, reduced)
        storyScene = m.createStoryScene(sc, reduced, logo)
      } catch {
        setNo3d(true)
        return
      }
      raf = requestAnimationFrame(frame)
      if (reduced) { window.addEventListener('scroll', onScrollReduced, { passive: true }); window.addEventListener('resize', onScrollReduced) }
    }).catch(() => setNo3d(true))

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      hero.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScrollReduced)
      window.removeEventListener('resize', onScrollReduced)
      heroIO.disconnect(); storyIO.disconnect()
      heroScene?.dispose(); storyScene?.dispose()
    }
  }, [siteMounted])

  const goToSection = (event: ReactMouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id)
    if (!target) return
    event.preventDefault()
    setMenuOpen(false)
    target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' })
    window.history.replaceState(null, '', '#' + id)
  }

  const list = category === 'All' ? TOPICS : [...TOPICS.filter((v) => v.cat === category), ...TOPICS.filter((v) => v.cat !== category)]
  const feat = list[featured] ?? list[0]
  const rest = list.filter((v) => v !== feat)
  const estimate = Math.round((videosPerWeek * rate * 4.3) / 10) * 10
  const commentCard = ([n, h, town, r, t, l, time, on]: (typeof comments)[number], key: string) => (
    <article className="cmt" key={key}>
      <span className="onv"><Icon name="play" /> on “{on}”</span>
      <div className="wr">
        <span className="av">{n.split(' ').map((p) => p[0]).join('')}</span>
        <span><strong>{n}</strong><span className={'role ' + r}>{r === 'c' ? 'Creator' : 'Viewer'}</span><small>@{h} · {town} · {time}</small></span>
      </div>
      <p>{t}</p>
      <div className="a2"><span><Icon name="heart" />{l}</span><span><Icon name="cmt" />Reply</span><span style={{ marginLeft: 'auto' }}><Icon name="share" /></span></div>
    </article>
  )
  const laneA = [...comments.slice(0, 3), ...comments.slice(3)], laneB = [...comments.slice(3), ...comments.slice(0, 3)]

  return (
    <>
      {showIntro && (
        <Suspense fallback={<div className="fixed inset-0 z-[100] grid place-items-center bg-[#060D09]" aria-label="Loading 3D intro"><img src={dramaIcon} alt="" className="h-16 w-auto motion-safe:animate-pulse" /></div>}>
          <CinematicIntro onRevealSite={handleRevealSite} onFinish={handleIntroFinish} />
        </Suspense>
      )}
      {siteMounted ? (
        <div aria-hidden={showIntro}>
          {/* Header: kept the same as the previous landing page */}
          <header className="sticky top-0 z-50 px-2 pt-2 sm:px-4 sm:pt-3 lg:px-6">
            <div className={'mx-auto w-full max-w-[1440px] rounded-[1.5rem] border border-[#24372C]/10 bg-[#F4F1EA]/95 transition-shadow duration-300 sm:rounded-[1.75rem] ' + (scrolled ? 'shadow-[0_14px_40px_-18px_rgba(36,55,44,0.45)]' : '')}>
              <div className="flex h-16 items-center justify-between gap-3 pl-4 pr-2 sm:pl-5">
                <Brand to="/" />
                <nav aria-label="Landing navigation" className="hidden items-center gap-1 lg:flex">
                  {navLinks.map(([id, label]) => (
                    <a key={id} href={'#' + id} onClick={(e) => goToSection(e, id)} className={'relative rounded-full px-4 py-2 text-sm! font-semibold! transition-colors hover:bg-[#24372C]/6 ' + (activeSection === id ? 'text-[#24372C]!' : 'text-[#24372C]/65!')}>
                      {label}
                      <span className={'absolute bottom-1 left-1/2 h-0.5 -translate-x-1/2 rounded-full bg-[#24372C] transition-all duration-300 ' + (activeSection === id ? 'w-4' : 'w-0')} />
                    </a>
                  ))}
                </nav>
                <div className="flex items-center gap-1.5">
                  <Link to="/login" className="hidden rounded-full px-4 py-2 text-sm! font-semibold! transition hover:bg-[#24372C]/6 sm:inline-flex">Log in</Link>
                  <Link to="/register" className="rounded-full bg-[#24372C] px-4 py-2.5 text-sm! font-semibold! text-[#F4F1EA]! shadow-[0_10px_24px_-12px_rgba(36,55,44,0.9)] transition hover:bg-[#2F4739] whitespace-nowrap sm:px-5">Sign up<span className="hidden sm:inline"> free</span></Link>
                  <button type="button" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)} className="grid size-10 place-items-center rounded-full border border-[#24372C]/15 lg:hidden">{menuOpen ? <CloseIcon /> : <MenuIcon />}</button>
                </div>
              </div>
              <div className={'grid transition-all duration-500 lg:hidden ' + (menuOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                <div className="overflow-hidden">
                  <nav className="flex flex-col px-5 pb-4">
                    {navLinks.map(([id, label]) => <a key={id} href={'#' + id} onClick={(e) => goToSection(e, id)} className="border-b border-[#24372C]/8 py-3 text-[15px]! font-semibold! last:border-0">{label}</a>)}
                    <Link to="/login" onClick={() => setMenuOpen(false)} className="py-3 text-[15px]! font-semibold! sm:hidden">Log in</Link>
                  </nav>
                </div>
              </div>
            </div>
          </header>
        <div className="dl">
          <IconSprite />

          <main id="top">
            {/* ================= HERO ================= */}
            <section className="hero" id="hero" ref={heroRef}>
              <div className="blobs" aria-hidden="true"><i /><i /><i /><i /></div>
              <div className="wrap">
                <div className="hc">
                  <span className="tag rise"><b>Free</b>Telugu app for jobs &amp; skills</span>
                  <h1 className="rise d1">Telugu job &amp; skill videos that <span className="u gt">pay<svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path d="M4 14 C 50 4, 120 4, 196 10" /></svg></span>.</h1>
                  <p className="lede rise d2">Watch 1-minute videos free. Upload yours and earn ₹20–50 for each approved video.</p>
                  <div className="ctas rise d3">
                    <Link className="btn go" to="/register">Create free account <span className="arr"><Icon name="arrow" /></span></Link>
                    <a className="btn line" href="#videos" onClick={(e) => goToSection(e, 'videos')}><Icon name="play" /> Watch videos</a>
                  </div>
                  <div className="meta rise d3">
                    <span><Icon name="check" />Free to join</span><span><Icon name="check" />Ages 18–24</span><span><Icon name="check" />Telangana &amp; AP</span>
                    <span><Icon name="spark" /><button type="button" onClick={() => setShowIntro(true)} style={{ fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 }}>Watch 3D intro</button></span>
                  </div>
                  {/* Pilot goals for the first 90 days, from the Drama.Money plan */}
                  <div className="mini-stats rise d4"><div><strong>300</strong><span>creators</span></div><div><strong>1,500</strong><span>approved videos</span></div><div><strong>3,000</strong><span>weekly viewers</span></div></div>
                  <p className="sample rise d4">Pilot goals for the first 90 days</p>
                </div>
                <div className="h3d">
                  {no3d
                    ? <img className="h3d-fallback" src={TOPICS[0].posterUrl} alt="" />
                    : <canvas ref={heroCanvas} aria-label="A 3D phone playing a Drama.Money reel, with floating likes, comments, coins and an approved badge" />}
                </div>
              </div>
              <div className="scrollcue" aria-hidden="true"><i />Scroll</div>
            </section>

            {/* ================= VIDEOS ================= */}
            <section id="videos" className="band">
              <div className="wrap">
                <div className="head">
                  <div>
                    <p className="eyebrow">Trending now</p>
                    <h2 className="h2">Short videos that help you get a job</h2>
                    <p className="lede">Real tips in simple Telugu. Pick a topic, then tap any reel to feature it.</p>
                  </div>
                  <Link className="btn line sm" to={isAuthenticated ? '/app/reels' : '/register'}>Explore all reels <Icon name="arrow" /></Link>
                </div>
                <div className="pills" role="tablist" aria-label="Video categories">
                  {categories.map(([k, te]) => (
                    <button key={k} type="button" role="tab" aria-selected={category === k} className={'pill' + (category === k ? ' on' : '')} onClick={() => { setCategory(k); setFeatured(0) }}>
                      {k === 'All' ? 'All topics' : k}<small lang="te">{te}</small>
                    </button>
                  ))}
                </div>
                <div className="bento">
                  <article className="feat">
                    <button type="button" className="fv" onClick={() => openReel(feat)} aria-label={'Play ' + feat.title}>
                      <ReelVideo reel={feat} background={`linear-gradient(160deg,${feat.bg[0]},${feat.bg[1]})`} />
                      <span className="fp"><b><Icon name="play" /></b>Watch</span>
                    </button>
                    <div className="fi">
                      <div className="wr"><span className="av">{feat.ini}</span><span><strong style={{ fontSize: 15 }}>@{feat.by}</strong><small style={{ display: 'block', color: '#B9CDBE', fontSize: 13 }}>{feat.town} · {feat.time}</small></span></div>
                      <h3 lang="te">{feat.title}</h3>
                      <div className="fs"><span><Icon name="play" />{feat.views} views</span><span><Icon name="heart" />{compact(feat.likes)}</span><span><Icon name="cmt" />{feat.cm}</span></div>
                    </div>
                  </article>
                  {rest.map((v) => (
                    <button key={v.id} type="button" className="rc" onClick={() => setFeatured(list.indexOf(v))} aria-label={'Feature ' + v.title}>
                      <div className="fr">
                        <ReelVideo reel={v} />
                        <div className="bot"><p lang="te">{v.title}</p><div><span><Icon name="play" />{v.views}</span><span><Icon name="heart" />{compact(v.likes)}</span></div></div>
                      </div>
                      <div className="by"><span className="av">{v.ini}</span>@{v.by}</div>
                    </button>
                  ))}
                  <Link className="more" to={isAuthenticated ? '/app/reels' : '/register'}>
                    <span className="mp"><Icon name="play" /></span>
                    <strong>New reels every day</strong>
                    <span>Jobs, interviews, exams and skills, in simple Telugu.</span>
                    <span className="mg">Explore all reels <Icon name="arrow" /></span>
                  </Link>
                </div>
              </div>
            </section>

            {/* ================= HOW IT WORKS: scroll-driven 3D story ================= */}
            <section className="story" id="how" data-ch={chapter}>
              <div className="wrap">
                <div className="stick" style={no3d ? { display: 'none' } : undefined}>
                  <canvas ref={storyCanvas} aria-label="A 3D phone that turns through each step as you scroll" />
                  <div className="count" aria-hidden="true">{chapters.map((c, i) => <b key={c.tag} className={i === chapter ? 'on' : ''} />)}</div>
                </div>
                <div className="chaps">
                  <div className="story-head">
                    <p className="eyebrow">How it works</p>
                    <h2 className="h2">From watching to earning in 5 steps</h2>
                    <p className="lede">Scroll to follow one video from sign-up to payout.</p>
                  </div>
                  {chapters.map((c, i) => (
                    <div key={c.tag} id={i === 4 ? 'earn' : undefined} ref={(el) => { chapterRefs.current[i] = el }} className={'chap' + (i === chapter || no3d ? ' on' : '')}>
                      <span className="n"><b>{i + 1}</b>{c.tag}</span>
                      <h3>{c.title}</h3>
                      {i === 4 && <div className="big">₹20–50<small>per approved video</small></div>}
                      <p>{c.text}</p>
                      {c.points.length > 0 && <ul>{c.points.map((p) => <li key={p}><Icon name="check" />{p}</li>)}</ul>}
                      {i === 3 && <div className="ban">{notAllowed.map((b) => <span key={b}><Icon name="no" />{b}</span>)}</div>}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* ================= EARNINGS CALCULATOR ================= */}
            <section className="band calcsec">
              <div className="wrap">
                <div>
                  <p className="eyebrow">Creator earnings</p>
                  <h2 className="h2">Your knowledge can pay you</h2>
                  <p className="lede">You earn for approved videos and real viewers, not fake views. Move the slider to see what a regular week could add up to.</p>
                  <div className="rules">{rules.map(([b, s]) => <div key={b}><b>{b}</b><span>{s}</span></div>)}</div>
                </div>
                <div className="calc">
                  <label htmlFor="dl-vids">Approved videos per week <b>{videosPerWeek}</b></label>
                  <input type="range" id="dl-vids" min={1} max={14} value={videosPerWeek} onChange={(e) => setVideosPerWeek(Number(e.target.value))} aria-describedby="dl-vids-help" />
                  <span id="dl-vids-help" style={{ fontSize: 13, color: '#8FA894' }}>Up to 2 paid videos a day</span>
                  <div className="seg" role="radiogroup" aria-label="Rate per video">
                    {[20, 35, 50].map((r) => <button key={r} type="button" role="radio" aria-checked={rate === r} className={rate === r ? 'on' : ''} onClick={() => setRate(r)}>₹{r} / video</button>)}
                  </div>
                  <div className="est"><span>Estimated per month, before bonuses</span><strong>₹{estimate.toLocaleString('en-IN')}</strong></div>
                  <p className="small">Only a guide. The rate depends on each video's category.</p>
                </div>
              </div>
            </section>

            {/* ================= COMMUNITY ================= */}
            <section id="creators" className="band" style={{ overflow: 'hidden', background: 'var(--paper)' }}>
              <div className="wrap" style={{ textAlign: 'center', maxWidth: 820 }}>
                <p className="eyebrow">Community</p>
                <h2 className="h2">Comments from our creators and viewers</h2>
                <p className="lede" style={{ marginInline: 'auto' }}>Students and freshers from Warangal to Tirupati, learning from each other.</p>
              </div>
              <div className="lanes">
                <div className="lane">{[...laneA, ...laneA].map((c, i) => commentCard(c, 'a' + i))}</div>
                <div className="lane rev">{[...laneB, ...laneB].map((c, i) => commentCard(c, 'b' + i))}</div>
              </div>
            </section>

            {/* ================= FAQ ================= */}
            <section id="faq" className="band faq">
              <div className="wrap">
                <div>
                  <p className="eyebrow">FAQ</p>
                  <h2 className="h2">Questions you may have</h2>
                  <div className="ask"><strong>Still have a question?</strong><p>Sign up and ask from the app. Our team replies in Telugu or English.</p></div>
                </div>
                <div>
                  {faqs.map(([q, a], i) => {
                    const open = openFaq === i
                    return (
                      <div key={q} className={'qa' + (open ? ' open' : '')}>
                        <button type="button" aria-expanded={open} onClick={() => setOpenFaq(open ? -1 : i)}><strong>{q}</strong><span className="pm"><Icon name="plus" /></span></button>
                        <div className="ans"><div><p>{a}</p></div></div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </section>

            {/* ================= CTA ================= */}
            <section className="cta" aria-label="Get started">
              <div className="wrap">
                <div className="box">
                  <div className="coins" aria-hidden="true"><span>₹</span><span>₹</span><span>₹</span></div>
                  <h2>Start learning today. Start earning when you're ready.</h2>
                  <p>Free for everyone aged 18–24 in Telangana and Andhra Pradesh. Sign up with your mobile number in a minute.</p>
                  <div className="ctas">
                    <Link className="btn go" to="/register">Create free account <span className="arr"><Icon name="arrow" /></span></Link>
                    <Link className="btn line" to="/login">Log in</Link>
                  </div>
                </div>
              </div>
            </section>
          </main>
          <SiteFooter />

          <button type="button" aria-label="Back to top" className={'totop' + (scrolled ? ' show' : '')} onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' })}><Icon name="up" /></button>

          {previewReel && (
            <div className="sheet open" role="dialog" aria-modal="true" aria-label={previewReel.title} onClick={() => setPreviewReel(null)}>
              <div className="in" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="x" aria-label="Close" onClick={() => setPreviewReel(null)} autoFocus><Icon name="close" /></button>
                <ReelVideo reel={previewReel} />
                <h3 lang="te">{previewReel.title}</h3>
                <p>Sign up free to watch the full video. It takes a minute.</p>
                <div className="ctas"><Link className="btn go" to="/register">Sign up free</Link><Link className="btn line" to="/login">Log in</Link></div>
              </div>
            </div>
          )}
        </div>
        </div>
      ) : null}
    </>
  )
}
