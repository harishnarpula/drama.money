/**
 * Drama.money landing page: animated topic reels and phone screens, drawn on a 2D canvas.
 *
 * Everything is drawn in a 360px-wide logical space; callers scale the context first.
 * The same drawings feed the 3D phone screens (live) and were used to export
 * public/videos/reel-*.mp4 and reel-*.webp.
 */

export type ReelId = 'interview' | 'exams' | 'skills' | 'resume' | 'jobs' | 'freshers'

export interface ReelTopic {
  id: ReelId
  cat: string
  te: string
  title: string
  by: string
  ini: string
  town: string
  views: string
  likes: number
  cm: number
  time: string
  bg: [string, string]
  fg: string
  ac: string
  videoUrl: string
  posterUrl: string
}

const topic = (t: Omit<ReelTopic, 'videoUrl' | 'posterUrl'>): ReelTopic => ({ ...t, videoUrl: `${import.meta.env.BASE_URL}videos/reel-${t.id}.mp4`, posterUrl: `${import.meta.env.BASE_URL}videos/reel-${t.id}.webp` })

export const TOPICS: ReelTopic[] = [
  topic({ id: 'interview', cat: 'Interview', te: 'ఇంటర్వ్యూ', title: 'HR రౌండ్‌లో మొదటి ప్రశ్నకు జవాబు', by: 'srikanth.hr', ini: 'SK', town: 'Warangal', views: '18K', likes: 2480, cm: 186, time: '0:58', bg: ['#2E5A43', '#152A1E'], fg: '#F4F1EA', ac: '#E8C877' }),
  topic({ id: 'exams', cat: 'Govt exams', te: 'పరీక్షలు', title: 'గ్రూప్ 2 పాలిటీ — 60 సెకన్లలో', by: 'lavanya.prep', ini: 'LV', town: 'Guntur', views: '12K', likes: 1912, cm: 240, time: '1:00', bg: ['#F6EBCF', '#E8D3A0'], fg: '#24372C', ac: '#2F8F55' }),
  topic({ id: 'skills', cat: 'Skills', te: 'స్కిల్స్', title: 'Excel VLOOKUP — తెలుగులో సింపుల్‌గా', by: 'ravi.skills', ini: 'RV', town: 'Karimnagar', views: '22K', likes: 3105, cm: 129, time: '2:10', bg: ['#FBFAF6', '#E6E0D5'], fg: '#24372C', ac: '#2F8F55' }),
  topic({ id: 'resume', cat: 'Resume', te: 'రెజ్యూమ్', title: 'ఫ్రెషర్ రెజ్యూమ్ ఫార్మాట్', by: 'divya.career', ini: 'DV', town: 'Vijayawada', views: '9K', likes: 1240, cm: 98, time: '1:20', bg: ['#DCE9DF', '#AFCBB7'], fg: '#24372C', ac: '#B98A2C' }),
  topic({ id: 'jobs', cat: 'Private jobs', te: 'ఉద్యోగాలు', title: 'ఈ వారం వాక్-ఇన్ డ్రైవ్స్', by: 'jobs.naveen', ini: 'NV', town: 'Hyderabad', views: '15K', likes: 2010, cm: 310, time: '0:45', bg: ['#24372C', '#0F1E16'], fg: '#F4F1EA', ac: '#5DBB7E' }),
  topic({ id: 'freshers', cat: 'Freshers', te: 'ఫ్రెషర్స్', title: 'క్యాంపస్ డ్రైవ్‌కి ముందు చెక్‌లిస్ట్', by: 'anu.campus', ini: 'AN', town: 'Tirupati', views: '8K', likes: 980, cm: 76, time: '0:38', bg: ['#C99A3C', '#8A6420'], fg: '#FFF8E8', ac: '#24372C' }),
]

/** Seconds in one reel loop. */
export const REEL_LOOP = 7

type Ctx = CanvasRenderingContext2D

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const ease = (t: number) => 1 - (1 - clamp(t)) ** 3
export const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x) }
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const compact = (n: number) => (n >= 1000 ? Math.round(n / 100) / 10 + 'K' : String(n))

function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath()
}
function font(c: Ctx, size: number, weight = 700, te = false) {
  c.font = `${weight} ${size}px ${te ? "'Drama Telugu'," : ''}Inter,system-ui,sans-serif`
}
function tick(c: Ctx, x: number, y: number, s: number, col: string) {
  c.save(); c.strokeStyle = col; c.lineWidth = s * 0.16; c.lineCap = 'round'; c.lineJoin = 'round'
  c.beginPath(); c.moveTo(x - s * 0.32, y); c.lineTo(x - s * 0.08, y + s * 0.24); c.lineTo(x + s * 0.34, y - s * 0.22); c.stroke(); c.restore()
}
function wrapText(c: Ctx, txt: string, x: number, y: number, maxW: number, lh: number) {
  let line = ''
  for (const w of txt.split(' ')) {
    const t = line ? line + ' ' + w : w
    if (c.measureText(t).width > maxW && line) { c.fillText(line, x, y); y += lh; line = w } else line = t
  }
  c.fillText(line, x, y)
  return y
}
function card(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, shadow = true) {
  c.save()
  if (shadow) { c.shadowColor = 'rgba(0,0,0,.18)'; c.shadowBlur = 24; c.shadowOffsetY = 10 }
  c.fillStyle = fill; rr(c, x, y, w, h, r); c.fill(); c.restore()
}
function centered(c: Ctx, text: string, x: number, y: number) { c.textAlign = 'center'; c.fillText(text, x, y); c.textAlign = 'left' }

type Scene = (c: Ctx, T: ReelTopic, t: number, W: number, y: number, h: number) => void

const SCENES: Record<ReelId, Scene> = {
  interview(c, T, t, W, y) {
    const a1 = ease((t - 0.2) / 0.5), a2 = ease((t - 1.1) / 0.5)
    c.save(); c.translate(-30 * (1 - a1), 0); c.globalAlpha *= a1
    card(c, 20, y + 6, W - 110, 62, 20, 'rgba(255,255,255,.95)')
    c.fillStyle = '#24372C'; font(c, 12, 700); c.fillText('HR', 38, y + 30); font(c, 17, 700); c.fillText('Tell me about yourself?', 38, y + 54)
    c.restore()
    const ans = "Hi, I'm Priya, a B.Com fresher from Warangal. I'm good with Excel and customers."
    const n = Math.floor(clamp((t - 1.4) / 2) * ans.length)
    c.save(); c.globalAlpha *= a2; c.translate(30 * (1 - a2), 0)
    card(c, 70, y + 88, W - 90, 112, 20, T.ac)
    c.fillStyle = '#2a1d00'; font(c, 12, 700); c.fillText('YOU', 90, y + 112); font(c, 16, 600)
    wrapText(c, ans.slice(0, n) + (n < ans.length && Math.floor(t * 3) % 2 ? '|' : ''), 90, y + 136, W - 130, 22)
    c.restore()
    ;['Name & degree', 'One real strength', 'Why this job'].forEach((s, i) => {
      const a = ease((t - 3.7 - i * 0.35) / 0.4)
      c.save(); c.globalAlpha *= a; c.translate(0, 14 * (1 - a))
      const yy = y + 222 + i * 52
      card(c, 20, yy, W - 40, 42, 14, 'rgba(255,255,255,.12)', false)
      c.beginPath(); c.arc(44, yy + 21, 12, 0, 7); c.fillStyle = T.ac; c.fill()
      c.fillStyle = '#2a1d00'; font(c, 13, 800); centered(c, String(i + 1), 44, yy + 26)
      c.fillStyle = T.fg; font(c, 16, 650); c.fillText(s, 66, yy + 27)
      c.restore()
    })
  },
  exams(c, _T, t, W, y, h) {
    const a = ease((t - 0.1) / 0.5)
    c.save(); c.globalAlpha *= a
    card(c, 20, y + 4, W - 40, 92, 20, '#fff')
    c.fillStyle = '#8A938C'; font(c, 12, 700); c.fillText('GROUP 2 · POLITY', 38, y + 30)
    c.fillStyle = '#24372C'; font(c, 18, 750); c.fillText('Article 21 protects your', 38, y + 56); c.fillText('right to…', 38, y + 80)
    const p = clamp((t - 0.5) / 3)
    c.lineWidth = 6; c.strokeStyle = 'rgba(36,55,44,.12)'; c.beginPath(); c.arc(W - 54, y + 50, 20, 0, 7); c.stroke()
    c.strokeStyle = p < 1 ? '#B98A2C' : '#2F8F55'; c.beginPath(); c.arc(W - 54, y + 50, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p)); c.stroke()
    font(c, 13, 800); c.fillStyle = '#24372C'; centered(c, String(Math.ceil(10 * (1 - p))), W - 54, y + 55)
    c.restore()
    const ok = t > 3.6
    ;['Equality', 'Life and liberty', 'Vote', 'Property'].forEach((s, i) => {
      const ai = ease((t - 0.4 - i * 0.15) / 0.4), right = ok && i === 1
      c.save(); c.globalAlpha *= ai * (ok && i !== 1 ? 0.45 : 1)
      const yy = y + 114 + i * 58
      card(c, 20, yy, W - 40, 46, 16, right ? '#2F8F55' : 'rgba(255,255,255,.75)', right)
      c.fillStyle = right ? '#fff' : '#24372C'; font(c, 14, 800); c.fillText('ABCD'[i], 40, yy + 29); font(c, 16, 650); c.fillText(s, 66, yy + 29)
      if (right) tick(c, W - 50, yy + 23, 20, '#fff')
      c.restore()
    })
    if (ok) {
      const s = ease((t - 3.8) / 0.4)
      c.save(); c.globalAlpha *= s; c.translate(W / 2, y + h - 6); c.scale(0.6 + 0.4 * s, 0.6 + 0.4 * s)
      card(c, -62, -20, 124, 40, 20, '#24372C'); c.fillStyle = '#E8C877'; font(c, 16, 800); centered(c, '+1 mark', 0, 7)
      c.restore()
    }
  },
  skills(c, _T, t, W, y) {
    const a = ease(t / 0.5)
    c.save(); c.globalAlpha *= a
    const fx = '=VLOOKUP(A2, B:C, 2, 0)', n = Math.floor(clamp((t - 0.5) / 1.8) * fx.length)
    card(c, 20, y + 4, W - 40, 44, 12, '#fff')
    c.fillStyle = '#2F8F55'; font(c, 14, 800); c.fillText('fx', 36, y + 31)
    c.fillStyle = '#24372C'; c.font = '600 15px ui-monospace,Menlo,Consolas,monospace'
    c.fillText(fx.slice(0, n) + (Math.floor(t * 3) % 2 && n < fx.length ? '|' : ''), 62, y + 31)
    const gx = 20, gy = y + 66, cw = (W - 40) / 3, rh = 40
    const rows = [['Roll no', 'Name', 'Marks'], ['101', 'Ravi', '86'], ['102', 'Sita', '91'], ['103', 'Arun', '78'], ['104', 'Meena', '88']]
    card(c, gx, gy, W - 40, rh * 5, 12, '#fff')
    rows.forEach((r, i) => r.forEach((v, j) => {
      const x = gx + j * cw, yy = gy + i * rh
      if (i === 0) { c.fillStyle = '#E6E0D5'; c.fillRect(x, yy, cw, rh) }
      c.strokeStyle = 'rgba(36,55,44,.1)'; c.lineWidth = 1; c.strokeRect(x, yy, cw, rh)
      let show = true, flash = 0
      if (j === 2 && i > 0) { const st = 2.6 + i * 0.35; show = t > st; flash = clamp(1 - (t - st) / 0.6) }
      if (flash > 0) { c.fillStyle = `rgba(47,143,85,${0.35 * flash})`; c.fillRect(x, yy, cw, rh) }
      if (show) { c.fillStyle = i === 0 ? '#657067' : '#24372C'; font(c, i === 0 ? 12 : 15, i === 0 ? 700 : 600); c.fillText(v, x + 12, yy + 26) }
    }))
    if (t > 4.4) {
      c.globalAlpha *= ease((t - 4.4) / 0.4)
      card(c, W / 2 - 88, gy + rh * 5 + 18, 176, 40, 20, '#2F8F55'); c.fillStyle = '#fff'; font(c, 15, 750); centered(c, 'Done in 2 seconds', W / 2, gy + rh * 5 + 43)
    }
    c.restore()
  },
  resume(c, _T, t, W, y, h) {
    const a = ease(t / 0.6)
    c.save(); c.globalAlpha *= a; c.translate(0, 20 * (1 - a))
    const px = 40, pw = W - 80, ph = Math.min(h - 10, 360)
    card(c, px, y + 4, pw, ph, 10, '#fff')
    c.fillStyle = '#24372C'; rr(c, px + 18, y + 24, (pw - 36) * ease((t - 0.4) / 0.5), 22, 5); c.fill()
    c.fillStyle = 'rgba(36,55,44,.25)'; rr(c, px + 18, y + 54, pw * 0.5 * ease((t - 0.7) / 0.5), 9, 4); c.fill()
    ;['Education', 'Projects', 'Skills'].forEach((s, i) => {
      const st = 1.1 + i * 0.8, ai = ease((t - st) / 0.4), yy = y + 86 + i * 84
      c.save(); c.globalAlpha *= ai
      c.fillStyle = '#24372C'; font(c, 13, 800); c.fillText(s.toUpperCase(), px + 18, yy + 12)
      ;[1, 0.82, 0.6].forEach((wf, k) => { c.fillStyle = 'rgba(36,55,44,.12)'; rr(c, px + 18, yy + 24 + k * 15, (pw - 60) * wf * ease((t - st - 0.15 - k * 0.1) / 0.4), 7, 3); c.fill() })
      const ck = ease((t - st - 0.5) / 0.3)
      c.beginPath(); c.arc(px + pw - 28, yy + 8, 11 * ck, 0, 7); c.fillStyle = '#2F8F55'; c.fill()
      if (ck > 0.9) tick(c, px + pw - 28, yy + 8, 13, '#fff')
      c.restore()
    })
    c.restore()
    if (t > 3.8) {
      const s = ease((t - 3.8) / 0.35)
      c.save(); c.globalAlpha *= s; c.translate(W - 92, y + ph - 30); c.rotate(-0.18); c.scale(1.6 - 0.6 * s, 1.6 - 0.6 * s)
      c.strokeStyle = '#B98A2C'; c.lineWidth = 3; rr(c, -58, -22, 116, 44, 10); c.stroke()
      c.fillStyle = '#B98A2C'; font(c, 18, 850); centered(c, '1 PAGE', 0, 7)
      c.restore()
    }
  },
  jobs(c, T, t, W, y, h) {
    c.fillStyle = T.fg; font(c, 22, 800)
    c.save(); c.globalAlpha *= ease(t / 0.4); c.fillText('Walk-ins this week', 20, y + 20)
    font(c, 14, 600); c.globalAlpha *= 0.7; c.fillText('Freshers welcome · Hyderabad', 20, y + 44); c.restore()
    ;[['Customer support', 'Hitech City', 'Mon · 10 AM'], ['Sales trainee', 'Ameerpet', 'Tue · 11 AM'], ['Data entry', 'Kukatpally', 'Wed · 9 AM']].forEach(([r, p, d], i) => {
      const a = ease((t - 0.5 - i * 0.45) / 0.55)
      c.save(); c.globalAlpha *= a; c.translate(60 * (1 - a), 0)
      const yy = y + 68 + i * 92
      card(c, 20, yy, W - 40, 78, 18, 'rgba(255,255,255,.96)')
      c.fillStyle = '#E3F1E7'; rr(c, 34, yy + 14, 50, 50, 14); c.fill()
      c.fillStyle = '#2F8F55'; c.beginPath(); c.arc(59, yy + 34, 9, Math.PI, 0); c.lineTo(59, yy + 52); c.closePath(); c.fill()
      c.fillStyle = '#E3F1E7'; c.beginPath(); c.arc(59, yy + 34, 3.5, 0, 7); c.fill()
      c.fillStyle = '#24372C'; font(c, 16, 750); c.fillText(r, 98, yy + 34)
      font(c, 13, 550); c.fillStyle = '#657067'; c.fillText(p + ' · ' + d, 98, yy + 56)
      c.restore()
    })
    if (t > 2.4) {
      c.save(); c.globalAlpha *= ease((t - 2.4) / 0.4)
      card(c, 20, y + h - 44, W - 40, 44, 22, T.ac); c.fillStyle = '#0F1E16'; font(c, 15, 750); centered(c, 'Bring resume + ID proof', W / 2, y + h - 16)
      c.restore()
    }
  },
  freshers(c, T, t, W, y) {
    c.fillStyle = T.fg; font(c, 22, 800); c.fillText('Campus drive checklist', 20, y + 20)
    const items = ['Resume, 2 printed copies', 'College ID + Aadhaar', '2 passport photos', 'Formal shirt, ironed', 'Reach by 8:45 AM']
    let done = 0
    items.forEach((s, i) => {
      const st = 0.6 + i * 0.55, ck = ease((t - st) / 0.3)
      if (t > st + 0.2) done++
      const yy = y + 46 + i * 54
      card(c, 20, yy, W - 40, 44, 14, 'rgba(255,255,255,.95)', false)
      c.beginPath(); c.arc(44, yy + 22, 12, 0, 7); c.fillStyle = ck > 0 ? `rgba(36,55,44,${ck})` : '#fff'; c.fill()
      c.strokeStyle = '#24372C'; c.lineWidth = 2; c.stroke()
      if (ck > 0.6) tick(c, 44, yy + 22, 14, '#FFF8E8')
      c.fillStyle = '#24372C'; font(c, 15, 650); c.fillText(s, 66, yy + 27)
      if (ck > 0.9) { c.strokeStyle = 'rgba(36,55,44,.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(66, yy + 22); c.lineTo(66 + c.measureText(s).width * ck, yy + 22); c.stroke() }
    })
    const r = y + 46 + 5 * 54 + 30, p = done / 5
    c.lineWidth = 8; c.strokeStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(W / 2, r + 10, 26, 0, 7); c.stroke()
    c.strokeStyle = '#24372C'; c.beginPath(); c.arc(W / 2, r + 10, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); c.stroke()
    c.fillStyle = T.fg; font(c, 14, 800); centered(c, done + '/5', W / 2, r + 15)
  },
}

/**
 * Draws one reel frame into a W x H logical area (W is normally 360).
 * `ui` adds the in-app overlay (story bars, rail, creator and Telugu caption).
 */
export function drawReel(c: Ctx, T: ReelTopic, time: number, W: number, H: number, ui: boolean) {
  const g = c.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1])
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  const b = c.createRadialGradient(W * 0.85, H * 0.12, 0, W * 0.85, H * 0.12, W * 0.7)
  b.addColorStop(0, 'rgba(255,255,255,.22)'); b.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = b; c.fillRect(0, 0, W, H)
  const lt = ((time % REEL_LOOP) + REEL_LOOP) % REEL_LOOP
  const fade = clamp(1 - (lt - 6.4) / 0.6) * clamp(lt / 0.25)
  const top = ui ? H * 0.12 : H * 0.07, area = ui ? H * 0.62 : H * 0.66
  c.save(); c.globalAlpha = fade
  font(c, 13, 700)
  const label = T.cat.toUpperCase(), cw = c.measureText(label).width + 26
  card(c, 20, top, cw, 28, 14, T.fg === '#24372C' ? 'rgba(36,55,44,.1)' : 'rgba(255,255,255,.16)', false)
  c.fillStyle = T.fg; c.fillText(label, 33, top + 19)
  SCENES[T.id](c, T, lt, W, top + 48, area - 48)
  c.restore()
  if (!ui) return
  const sh = c.createLinearGradient(0, H * 0.6, 0, H); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.72)')
  c.fillStyle = sh; c.fillRect(0, H * 0.6, W, H * 0.4)
  c.beginPath(); c.arc(36, H - 118, 14, 0, 7); c.fillStyle = '#E6E0D5'; c.fill()
  c.fillStyle = '#24372C'; font(c, 11, 800); centered(c, T.ini, 36, H - 114)
  c.fillStyle = '#fff'; font(c, 14, 700); c.fillText('@' + T.by, 58, H - 113)
  font(c, 17, 600, true); wrapText(c, T.title, 22, H - 80, W - 90, 24)
  font(c, 12, 500); c.globalAlpha = 0.8; c.fillText('♫ Original audio · ' + T.town, 22, H - 30); c.globalAlpha = 1
  const rx = W - 34
  ;[['♥', compact(T.likes)], ['…', String(T.cm)], ['➤', 'Share']].forEach(([s, l], i) => {
    const yy = H - 250 + i * 62
    c.beginPath(); c.arc(rx, yy, 19, 0, 7); c.fillStyle = 'rgba(255,255,255,.16)'; c.fill()
    c.fillStyle = '#fff'; font(c, i === 0 ? 20 : 16, 700); centered(c, s, rx, yy + 7); font(c, 11, 700); centered(c, l, rx, yy + 36)
  })
  const bw = (W - 40) / 3 - 6
  for (let i = 0; i < 3; i++) {
    c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, 20 + i * (bw + 6), 40, bw, 3, 1.5); c.fill()
    if (i === 0) { c.fillStyle = '#fff'; rr(c, 20, 40, bw * (lt / REEL_LOOP), 3, 1.5); c.fill() }
  }
  font(c, 13, 600); c.fillStyle = 'rgba(255,255,255,.7)'; centered(c, 'Following', W / 2 - 46, 70)
  c.fillStyle = '#fff'; centered(c, 'For you', W / 2 + 44, 70); c.fillRect(W / 2 + 22, 76, 44, 2)
}

/**
 * The phone screens for the "How it works" story: 0 sign up, 1 watch, 2 upload, 3 review, 4 earned.
 * `lp` is how far the reader is through that step (0 to 1).
 */
export function drawStep(c: Ctx, i: number, t: number, lp: number, W: number, H: number, logo: HTMLImageElement | null) {
  if (i === 1) { drawReel(c, TOPICS[0], t, W, H, true); return }
  if (i === 4) { c.fillStyle = '#24372C'; c.fillRect(0, 0, W, H) } else {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FBFAF6'); g.addColorStop(1, '#EFEAE0'); c.fillStyle = g; c.fillRect(0, 0, W, H)
  }
  c.textAlign = 'left'
  if (i === 0) {
    if (logo && logo.complete && logo.naturalWidth) { const lw = 200, lh = (lw * logo.naturalHeight) / logo.naturalWidth; c.drawImage(logo, (W - lw) / 2, 120, lw, lh) }
    c.fillStyle = '#24372C'; font(c, 26, 800); centered(c, 'Join in a minute', W / 2, 240)
    font(c, 15, 500); c.fillStyle = '#657067'; centered(c, 'We sent an OTP to your number', W / 2, 268)
    card(c, 28, 300, W - 56, 56, 16, '#fff'); c.fillStyle = '#24372C'; font(c, 17, 650); c.fillText('+91  98480 •••••', 48, 335)
    const k = Math.floor(clamp(lp * 1.4) * 6), bw = (W - 56 - 50) / 6
    for (let j = 0; j < 6; j++) {
      const x = 28 + j * (bw + 10)
      card(c, x, 380, bw, 62, 14, '#fff', false); c.strokeStyle = j < k ? '#2F8F55' : '#E2DCD1'; c.lineWidth = 2; rr(c, x, 380, bw, 62, 14); c.stroke()
      if (j < k) { c.fillStyle = '#24372C'; font(c, 24, 800); centered(c, '471903'[j], x + bw / 2, 420) }
    }
    card(c, 28, H - 150, W - 56, 58, 29, '#24372C'); c.fillStyle = '#F4F1EA'; font(c, 17, 700); centered(c, k >= 6 ? 'Verified ✓' : 'Continue', W / 2, H - 113)
    font(c, 13, 500); c.fillStyle = '#8A938C'; centered(c, 'Free · Ages 18–24 · TG & AP', W / 2, H - 60)
  }
  if (i === 2) {
    c.fillStyle = '#24372C'; font(c, 24, 800); c.fillText('New video', 28, 110)
    c.save(); rr(c, 28, 135, W - 56, 260, 22); c.clip(); c.translate(28, 135); drawReel(c, TOPICS[2], 2.8, W - 56, 260, false); c.restore()
    card(c, 28, 412, W - 56, 52, 14, '#fff'); c.fillStyle = '#24372C'; font(c, 15, 600, true); c.fillText('Excel VLOOKUP — తెలుగులో', 44, 444)
    ;['Jobs', 'Interview', 'Skills', 'Exams'].forEach((s, j) => {
      font(c, 13, 650)
      const w = c.measureText(s).width + 28, x = 28 + [0, 62, 152, 220][j], on = j === 2
      card(c, x, 478, w, 34, 17, on ? '#E3F1E7' : '#fff', false); c.strokeStyle = on ? '#2F8F55' : '#E2DCD1'; c.lineWidth = 1.5; rr(c, x, 478, w, 34, 17); c.stroke()
      c.fillStyle = on ? '#2F8F55' : '#657067'; c.fillText(s, x + 14, 500)
    })
    const p = clamp(lp * 1.3)
    c.fillStyle = '#657067'; font(c, 14, 600); c.fillText(p < 1 ? 'Uploading…' : 'Uploaded', 28, 552)
    c.textAlign = 'right'; c.fillText(Math.round(p * 100) + '%', W - 28, 552); c.textAlign = 'left'
    c.fillStyle = '#E6E0D5'; rr(c, 28, 564, W - 56, 10, 5); c.fill()
    const gg = c.createLinearGradient(28, 0, W - 28, 0); gg.addColorStop(0, '#2F8F55'); gg.addColorStop(1, '#E8C877'); c.fillStyle = gg; rr(c, 28, 564, (W - 56) * p, 10, 5); c.fill()
    card(c, 28, H - 150, W - 56, 58, 29, p < 1 ? '#8A938C' : '#24372C'); c.fillStyle = '#F4F1EA'; font(c, 17, 700); centered(c, 'Send for review', W / 2, H - 113)
  }
  if (i === 3) {
    c.fillStyle = '#24372C'; font(c, 24, 800); c.fillText('Review', 28, 110)
    font(c, 14, 500); c.fillStyle = '#657067'; c.fillText('Usually within a few hours', 28, 134)
    const n = Math.floor(clamp(lp * 1.25) * 5)
    ;['Video frames', 'Telugu speech', 'Title & description', 'Thumbnail'].forEach((s, j) => {
      const y = 170 + j * 70, ok = j < n
      card(c, 28, y, W - 56, 56, 16, ok ? '#E3F1E7' : '#fff', false)
      c.beginPath(); c.arc(58, y + 28, 13, 0, 7); c.fillStyle = ok ? '#2F8F55' : '#fff'; c.fill(); c.strokeStyle = ok ? '#2F8F55' : '#E2DCD1'; c.lineWidth = 2; c.stroke()
      if (ok) tick(c, 58, y + 28, 14, '#fff')
      c.fillStyle = '#24372C'; font(c, 16, 600); c.fillText(s, 84, y + 34)
      c.fillStyle = '#8A938C'; font(c, 12, 700); c.textAlign = 'right'; c.fillText('AI', W - 46, y + 33); c.textAlign = 'left'
    })
    const done = n >= 5
    card(c, 28, 460, W - 56, 70, 18, done ? '#24372C' : '#fff')
    c.fillStyle = done ? '#F4F1EA' : '#24372C'; font(c, 16, 700); c.fillText('Moderator review', 52, 502)
    c.textAlign = 'right'; font(c, 15, 700); c.fillStyle = done ? '#E8C877' : '#8A938C'; c.fillText(done ? 'Approved ✓' : n === 4 ? 'Reviewing…' : 'Waiting', W - 52, 502); c.textAlign = 'left'
  }
  if (i === 4) {
    const g = c.createRadialGradient(W / 2, 260, 0, W / 2, 260, 260); g.addColorStop(0, 'rgba(232,200,119,.35)'); g.addColorStop(1, 'rgba(232,200,119,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H)
    c.beginPath(); c.arc(W / 2, 220, 52, 0, 7); c.fillStyle = '#2F8F55'; c.fill(); tick(c, W / 2, 220, 56, '#fff')
    c.fillStyle = '#F4F1EA'; font(c, 20, 700); centered(c, 'Video approved', W / 2, 312)
    font(c, 64, 850); c.fillStyle = '#E8C877'; centered(c, '+₹' + Math.round(40 * ease(lp * 1.4)), W / 2, 392)
    font(c, 14, 500); c.fillStyle = '#B9CDBE'; centered(c, 'Paid to UPI after 7 days', W / 2, 424)
    card(c, 28, 470, W - 56, 140, 22, 'rgba(244,241,234,.08)', false)
    ;[['On hold', '₹280'], ['Ready', '₹410'], ['Paid', '₹550']].forEach(([l, v], j) => {
      const x = 28 + j * ((W - 56) / 3) + (W - 56) / 6
      c.fillStyle = '#B9CDBE'; font(c, 12, 600); centered(c, l, x, 512); c.fillStyle = '#F4F1EA'; font(c, 20, 800); centered(c, v, x, 542)
    })
    c.fillStyle = '#B9CDBE'; font(c, 12, 600); centered(c, 'Bonus: 72 / 100 real viewers', W / 2, 580)
    c.fillStyle = 'rgba(244,241,234,.14)'; rr(c, 48, 592, W - 96, 6, 3); c.fill()
    c.fillStyle = '#E8C877'; rr(c, 48, 592, (W - 96) * 0.72, 6, 3); c.fill()
  }
}
