import * as THREE from 'three'

export type QualityTier = 'ultra' | 'high' | 'balanced'

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

const reelCards = [
  {
    category: 'INTERVIEW PREP',
    title: 'HR Round · First Question',
    subtitle: 'Present → Past → Future in 60s',
    handle: '@srikanth.hr',
    initials: 'SK',
    town: 'Warangal',
    likes: '2.4K',
    comments: '186',
    topColor: '#2E4C3C',
    bottomColor: '#101C15',
    tag: 'Approved · +₹40',
  },
  {
    category: 'SKILL BUILDING',
    title: 'Excel VLOOKUP in Telugu',
    subtitle: '=VLOOKUP(A2, B:C, 2, 0)',
    handle: '@ravi.skills',
    initials: 'RV',
    town: 'Karimnagar',
    likes: '3.1K',
    comments: '129',
    topColor: '#3F5D4B',
    bottomColor: '#16261D',
    tag: 'Approved · +₹50',
  },
  {
    category: 'GOVT EXAMS',
    title: 'Group 2 Polity · Article 21',
    subtitle: 'Right to Life · 60-sec revision',
    handle: '@lavanya.prep',
    initials: 'LV',
    town: 'Guntur',
    likes: '1.9K',
    comments: '240',
    topColor: '#5B7062',
    bottomColor: '#1A2720',
    tag: 'Approved · +₹40',
  },
]

function drawReelSlideStatic(
  ctx: CanvasRenderingContext2D,
  w: number,
  slideH: number,
  yOffset: number,
  card: (typeof reelCards)[number],
) {
  const s = w / 512
  ctx.save()
  ctx.translate(0, yOffset)

  const grad = ctx.createLinearGradient(0, 0, w, slideH)
  grad.addColorStop(0, card.topColor)
  grad.addColorStop(1, card.bottomColor)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, slideH)

  const glow = ctx.createRadialGradient(w * 0.78, slideH * 0.18, 10 * s, w * 0.78, slideH * 0.18, 220 * s)
  glow.addColorStop(0, 'rgba(230, 224, 213, 0.24)')
  glow.addColorStop(1, 'rgba(230, 224, 213, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, slideH)

  // Soft fake shadow under lesson card (no expensive ctx.shadowBlur)
  const cardX = 42 * s
  const cardY = slideH * 0.24
  const cardW = w - 122 * s
  const cardH = 250 * s
  roundRectPath(ctx, cardX, cardY + 10 * s, cardW, cardH, 28 * s)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)'
  ctx.fill()

  roundRectPath(ctx, cardX, cardY, cardW, cardH, 28 * s)
  ctx.fillStyle = '#FBFAF6'
  ctx.fill()

  ctx.fillStyle = '#4E6E5A'
  ctx.font = `700 ${16 * s}px Inter, system-ui, sans-serif`
  ctx.fillText(card.category, cardX + 26 * s, cardY + 46 * s)

  ctx.fillStyle = '#17241D'
  ctx.font = `800 ${27 * s}px Inter, system-ui, sans-serif`
  ctx.fillText(card.title, cardX + 26 * s, cardY + 92 * s)

  ctx.fillStyle = '#3E5A49'
  ctx.font = `600 ${19 * s}px Inter, system-ui, sans-serif`
  ctx.fillText(card.subtitle, cardX + 26 * s, cardY + 132 * s)

  const heights = [0.45, 0.85, 0.6, 1, 0.55, 0.9, 0.4, 0.75, 0.95, 0.5, 0.8, 0.6]
  heights.forEach((amp, i) => {
    const bh = 32 * s * amp
    const bx = cardX + 26 * s + i * 20 * s
    const by = cardY + 190 * s - bh / 2
    roundRectPath(ctx, bx, by, 10 * s, bh, 5 * s)
    ctx.fillStyle = i % 3 === 0 ? '#24372C' : '#8FA894'
    ctx.fill()
  })

  roundRectPath(ctx, cardX, cardY + cardH + 22 * s, 198 * s, 44 * s, 22 * s)
  ctx.fillStyle = 'rgba(15, 28, 21, 0.68)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(185, 205, 190, 0.45)'
  ctx.lineWidth = 1.5 * s
  ctx.stroke()
  ctx.fillStyle = '#B9CDBE'
  ctx.font = `700 ${16 * s}px Inter, system-ui, sans-serif`
  ctx.fillText(`●  ${card.tag}`, cardX + 18 * s, cardY + cardH + 50 * s)

  const vignette = ctx.createLinearGradient(0, slideH * 0.54, 0, slideH)
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, 'rgba(6,12,9,0.88)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, slideH * 0.54, w, slideH * 0.46)

  const railX = w - 58 * s
  const railItems = [
    { icon: '♥', label: card.likes, active: true },
    { icon: '💬', label: card.comments, active: false },
    { icon: '🔖', label: 'Save', active: false },
    { icon: '↗', label: 'Share', active: false },
  ]
  railItems.forEach((item, idx) => {
    const iy = slideH * 0.53 + idx * 96 * s
    ctx.beginPath()
    ctx.arc(railX, iy, 27 * s, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)'
    ctx.fill()
    ctx.fillStyle = item.active ? '#FF5E7E' : '#F4F1EA'
    ctx.font = `700 ${24 * s}px Inter, system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(item.icon, railX, iy)
    ctx.fillStyle = '#F4F1EA'
    ctx.font = `700 ${14 * s}px Inter, system-ui, sans-serif`
    ctx.fillText(item.label, railX, iy + 40 * s)
  })
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  const avX = 46 * s
  const avY = slideH - 138 * s
  ctx.beginPath()
  ctx.arc(avX + 24 * s, avY, 24 * s, 0, Math.PI * 2)
  ctx.fillStyle = '#E6E0D5'
  ctx.fill()
  ctx.fillStyle = '#24372C'
  ctx.font = `800 ${17 * s}px Inter, system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(card.initials, avX + 24 * s, avY)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 ${21 * s}px Inter, system-ui, sans-serif`
  ctx.fillText(card.handle, avX + 62 * s, avY - 8 * s)

  ctx.fillStyle = 'rgba(230, 224, 213, 0.78)'
  ctx.font = `500 ${16 * s}px Inter, system-ui, sans-serif`
  ctx.fillText(`Original audio · ${card.town}`, avX + 62 * s, avY + 16 * s)

  roundRectPath(ctx, avX + 225 * s, avY - 18 * s, 88 * s, 32 * s, 16 * s)
  ctx.fillStyle = '#3E5A49'
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 ${14 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('+ Follow', avX + 240 * s, avY + 3 * s)

  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.font = `600 ${18 * s}px Inter, system-ui, sans-serif`
  ctx.fillText(`${card.title} — #telugujobs #skills`, 46 * s, slideH - 72 * s)

  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
  ctx.fillRect(0, slideH - 8 * s, w, 8 * s)
  ctx.fillStyle = '#6EE7B7'
  ctx.fillRect(0, slideH - 8 * s, w * 0.65, 8 * s)

  ctx.restore()
}

/**
 * Pre-baked 3-slide vertical reel atlas (scrolled in GPU shader via texture.offset.y = ZERO CPU cost!).
 */
export function createReelsAtlasTexture(tier: QualityTier): THREE.CanvasTexture {
  const w = tier === 'balanced' ? 384 : 512
  const slideH = w * 2
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = slideH * 3
  const ctx = canvas.getContext('2d')!

  drawReelSlideStatic(ctx, w, slideH, 0, reelCards[0])
  drawReelSlideStatic(ctx, w, slideH, slideH, reelCards[1])
  drawReelSlideStatic(ctx, w, slideH, slideH * 2, reelCards[2])

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.repeat.set(1, 1 / 3)
  tex.offset.set(0, 2 / 3)
  tex.anisotropy = tier === 'ultra' ? 8 : 4
  return tex
}

/**
 * Static Dynamic Island + Following/For you top chrome overlay (transparent, drawn ONCE).
 */
export function createPhoneChromeTexture(): THREE.CanvasTexture {
  const w = 512
  const h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  roundRectPath(ctx, w / 2 - 72, 20, 144, 34, 17)
  ctx.fillStyle = '#070C09'
  ctx.fill()

  ctx.textAlign = 'center'
  ctx.font = '700 17px Inter, system-ui, sans-serif'
  ctx.fillStyle = 'rgba(244, 241, 234, 0.6)'
  ctx.fillText('Following', w / 2 - 64, 86)

  ctx.fillStyle = '#FFFFFF'
  ctx.fillText('For you', w / 2 + 54, 86)
  roundRectPath(ctx, w / 2 + 28, 96, 52, 4, 2)
  ctx.fillStyle = '#6EE7B7'
  ctx.fill()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Pre-baked Scene 2 Creator Studio screen (progress bar animated via GPU mesh overlay = ZERO redraws).
 */
export function createCreatorStudioTexture(tier: QualityTier): THREE.CanvasTexture {
  const w = tier === 'balanced' ? 384 : 512
  const h = w * 2
  const s = w / 512
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#1B2E24')
  bg.addColorStop(1, '#0B140F')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  roundRectPath(ctx, 28 * s, 72 * s, w - 56 * s, h * 0.5, 28 * s)
  const camGrad = ctx.createLinearGradient(0, 72 * s, w, h * 0.55)
  camGrad.addColorStop(0, '#365644')
  camGrad.addColorStop(1, '#182920')
  ctx.fillStyle = camGrad
  ctx.fill()
  ctx.strokeStyle = 'rgba(185, 205, 190, 0.35)'
  ctx.lineWidth = 2 * s
  ctx.stroke()

  // Corner reticle marks
  ctx.strokeStyle = 'rgba(244, 241, 234, 0.65)'
  ctx.lineWidth = 3 * s
  const rx = 52 * s
  const ry = 98 * s
  const rw = w - 104 * s
  const rh = h * 0.5 - 52 * s
  const corner = 22 * s
  ;[
    [rx, ry, 1, 1],
    [rx + rw, ry, -1, 1],
    [rx, ry + rh, 1, -1],
    [rx + rw, ry + rh, -1, -1],
  ].forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath()
    ctx.moveTo(cx, cy + corner * dy)
    ctx.lineTo(cx, cy)
    ctx.lineTo(cx + corner * dx, cy)
    ctx.stroke()
  })

  roundRectPath(ctx, 56 * s, 108 * s, 134 * s, 36 * s, 18 * s)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(78 * s, 126 * s, 7 * s, 0, Math.PI * 2)
  ctx.fillStyle = '#F43F5E'
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 ${16 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('REC  00:42', 94 * s, 132 * s)

  roundRectPath(ctx, 74 * s, 210 * s, w - 148 * s, 175 * s, 22 * s)
  ctx.fillStyle = '#FBFAF6'
  ctx.fill()
  ctx.fillStyle = '#4E6E5A'
  ctx.font = `700 ${15 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('CREATING REEL', 98 * s, 248 * s)
  ctx.fillStyle = '#17241D'
  ctx.font = `800 ${24 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('Top 5 Interview Tips', 98 * s, 286 * s)
  ctx.fillStyle = '#526157'
  ctx.font = `600 ${17 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('#careers  #teluguyouth  #skills', 98 * s, 320 * s)

  const amps = [0.4, 0.8, 0.55, 0.95, 0.7, 0.45, 0.9, 0.6, 1, 0.5, 0.85, 0.65, 0.75, 0.4, 0.8, 0.55]
  amps.forEach((amp, i) => {
    const bh = 26 * s * amp
    roundRectPath(ctx, 98 * s + i * 19 * s, 354 * s - bh / 2, 9 * s, bh, 4.5 * s)
    ctx.fillStyle = '#24372C'
    ctx.fill()
  })

  // Upload pipeline card
  const upY = h * 0.61
  roundRectPath(ctx, 28 * s, upY, w - 56 * s, 290 * s, 28 * s)
  ctx.fillStyle = '#FBFAF6'
  ctx.fill()

  ctx.fillStyle = '#4E6E5A'
  ctx.font = `700 ${16 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('UPLOAD PIPELINE', 56 * s, upY + 46 * s)

  ctx.fillStyle = '#17241D'
  ctx.font = `800 ${26 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('Uploading Reel to Review', 56 * s, upY + 90 * s)

  // Static track behind animated GPU fill bar
  roundRectPath(ctx, 56 * s, upY + 118 * s, w - 112 * s, 18 * s, 9 * s)
  ctx.fillStyle = '#E6E0D5'
  ctx.fill()

  roundRectPath(ctx, 56 * s, upY + 166 * s, w - 112 * s, 88 * s, 18 * s)
  ctx.fillStyle = '#F2EFE8'
  ctx.fill()
  ctx.fillStyle = '#24372C'
  ctx.font = `700 ${19 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('career-guidance-reel.mp4', 78 * s, upY + 204 * s)
  ctx.fillStyle = '#526157'
  ctx.font = `500 ${16 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('1080×1920 · 60fps · Telugu Audio', 78 * s, upY + 232 * s)

  roundRectPath(ctx, w / 2 - 72 * s, 20 * s, 144 * s, 34 * s, 17 * s)
  ctx.fillStyle = '#070C09'
  ctx.fill()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = tier === 'ultra' ? 8 : 4
  return tex
}

/**
 * Pre-baked Scene 3 Earnings Card template (counter & progress animated cleanly via tiny overlay).
 */
export function createEarningsStaticTexture(tier: QualityTier): THREE.CanvasTexture {
  const w = tier === 'balanced' ? 384 : 512
  const h = w * 2
  const s = w / 512
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#FBFAF6'
  ctx.fillRect(0, 0, w, h)

  const heroGrad = ctx.createLinearGradient(0, 68 * s, w, 438 * s)
  heroGrad.addColorStop(0, '#2F4739')
  heroGrad.addColorStop(1, '#17241D')
  roundRectPath(ctx, 24 * s, 68 * s, w - 48 * s, 370 * s, 30 * s)
  ctx.fillStyle = heroGrad
  ctx.fill()

  roundRectPath(ctx, 52 * s, 104 * s, 232 * s, 36 * s, 18 * s)
  ctx.fillStyle = 'rgba(230, 224, 213, 0.14)'
  ctx.fill()
  ctx.fillStyle = '#BDE6DF'
  ctx.font = `700 ${15 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('●  CREATOR EARNINGS', 72 * s, 127 * s)

  ctx.fillStyle = 'rgba(230, 224, 213, 0.75)'
  ctx.font = `600 ${18 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('Eligible Rewards Earned', 52 * s, 184 * s)

  const buckets = [
    ['On Hold', '₹280'],
    ['UPI Ready', '₹410'],
    ['Paid Out', '₹550'],
  ]
  const boxW = (w - 128 * s) / 3
  buckets.forEach(([label, val], idx) => {
    const bx = 52 * s + idx * (boxW + 12 * s)
    roundRectPath(ctx, bx, 296 * s, boxW, 106 * s, 18 * s)
    ctx.fillStyle = 'rgba(230, 224, 213, 0.1)'
    ctx.fill()
    ctx.fillStyle = 'rgba(230, 224, 213, 0.65)'
    ctx.font = `600 ${15 * s}px Inter, system-ui, sans-serif`
    ctx.fillText(label, bx + 14 * s, 332 * s)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 ${24 * s}px Inter, system-ui, sans-serif`
    ctx.fillText(val, bx + 14 * s, 374 * s)
  })

  const bonY = 468 * s
  roundRectPath(ctx, 24 * s, bonY, w - 48 * s, 146 * s, 24 * s)
  ctx.fillStyle = '#F2EFE8'
  ctx.fill()
  ctx.fillStyle = '#24372C'
  ctx.font = `700 ${18 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('100 Real Viewers Bonus', 48 * s, bonY + 46 * s)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#059669'
  ctx.fillText('78 / 100', w - 48 * s, bonY + 46 * s)
  ctx.textAlign = 'left'

  roundRectPath(ctx, 48 * s, bonY + 72 * s, w - 96 * s, 16 * s, 8 * s)
  ctx.fillStyle = '#DCD6C9'
  ctx.fill()
  roundRectPath(ctx, 48 * s, bonY + 72 * s, (w - 96 * s) * 0.78, 16 * s, 8 * s)
  ctx.fillStyle = '#24372C'
  ctx.fill()

  ctx.fillStyle = '#526157'
  ctx.font = `500 ${14 * s}px Inter, system-ui, sans-serif`
  ctx.fillText('Rewards depend on approval & genuine viewers.', 48 * s, bonY + 116 * s)

  const items = [
    { title: 'HR Round First Question', amt: '+ ₹40', status: 'Approved · UPI Hold' },
    { title: 'Excel VLOOKUP in Telugu', amt: '+ ₹50', status: 'Approved · Payout Ready' },
  ]
  items.forEach((row, idx) => {
    const ry = 640 * s + idx * 126 * s
    roundRectPath(ctx, 24 * s, ry, w - 48 * s, 108 * s, 22 * s)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.strokeStyle = '#E6E0D5'
    ctx.lineWidth = 2 * s
    ctx.stroke()

    roundRectPath(ctx, 44 * s, ry + 26 * s, 56 * s, 56 * s, 16 * s)
    ctx.fillStyle = '#E8F6F0'
    ctx.fill()
    ctx.fillStyle = '#059669'
    ctx.font = `800 ${26 * s}px Inter, system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText('₹', 72 * s, ry + 63 * s)

    ctx.textAlign = 'left'
    ctx.fillStyle = '#17241D'
    ctx.font = `700 ${19 * s}px Inter, system-ui, sans-serif`
    ctx.fillText(row.title, 118 * s, ry + 48 * s)
    ctx.fillStyle = '#657067'
    ctx.font = `500 ${15 * s}px Inter, system-ui, sans-serif`
    ctx.fillText(row.status, 118 * s, ry + 78 * s)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#059669'
    ctx.font = `800 ${22 * s}px Inter, system-ui, sans-serif`
    ctx.fillText(row.amt, w - 48 * s, ry + 62 * s)
    ctx.textAlign = 'left'
  })

  roundRectPath(ctx, w / 2 - 72 * s, 20 * s, 144 * s, 34 * s, 17 * s)
  ctx.fillStyle = '#070C09'
  ctx.fill()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = tier === 'ultra' ? 8 : 4
  return tex
}

/**
 * Tiny 256x96 dynamic ₹ counter overlay updated ONLY when integer amount changes (~64KB instead of 8.4MB!).
 */
export interface EarningsCounterOverlay {
  texture: THREE.CanvasTexture
  updateAmount: (rupees: number) => void
}

export function createEarningsCounterOverlay(): EarningsCounterOverlay {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  let lastRupees = -1

  const updateAmount = (rupees: number) => {
    if (rupees === lastRupees) return
    lastRupees = rupees
    ctx.clearRect(0, 0, 256, 96)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 58px Inter, system-ui, sans-serif'
    ctx.textBaseline = 'middle'
    ctx.fillText(`₹${rupees.toLocaleString('en-IN')}`, 4, 52)
    texture.needsUpdate = true
  }

  updateAmount(0)
  return { texture, updateAmount }
}

/**
 * Generates crisp 9:16 3D video thumbnail textures for the Scene 2 floating gallery.
 */
export function createThumbnailTexture(
  category: string,
  title: string,
  views: string,
  topHex: string,
  bottomHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 448
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createLinearGradient(0, 0, 256, 448)
  grad.addColorStop(0, topHex)
  grad.addColorStop(1, bottomHex)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 448)

  roundRectPath(ctx, 22, 90, 212, 120, 14)
  ctx.fillStyle = 'rgba(251,250,246,0.95)'
  ctx.fill()
  ctx.fillStyle = '#4E6E5A'
  ctx.font = '700 10px Inter, system-ui, sans-serif'
  ctx.fillText(category, 37, 116)
  ctx.fillStyle = '#17241D'
  ctx.font = '800 16px Inter, system-ui, sans-serif'
  ctx.fillText(title, 37, 143)

  ctx.beginPath()
  ctx.arc(128, 280, 26, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(244,241,234,0.92)'
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(122, 269)
  ctx.lineTo(140, 280)
  ctx.lineTo(122, 291)
  ctx.closePath()
  ctx.fillStyle = '#24372C'
  ctx.fill()

  roundRectPath(ctx, 22, 385, 115, 28, 14)
  ctx.fillStyle = 'rgba(0,0,0,0.5)'
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 11px Inter, system-ui, sans-serif'
  ctx.fillText(`▶  ${views} views`, 34, 403)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Generates floating engagement badges (Likes, Views, Comments, Shares).
 */
export function createBadgeTexture(icon: string, value: string, label: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 144
  const ctx = canvas.getContext('2d')!

  roundRectPath(ctx, 8, 8, 368, 128, 32)
  ctx.fillStyle = 'rgba(18, 31, 24, 0.92)'
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(185, 205, 190, 0.42)'
  ctx.stroke()

  roundRectPath(ctx, 26, 30, 84, 84, 22)
  ctx.fillStyle = accentHex
  ctx.fill()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 38px Inter, system-ui, sans-serif'
  ctx.fillText(icon, 68, 74)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '800 32px Inter, system-ui, sans-serif'
  ctx.fillText(value, 130, 58)

  ctx.fillStyle = 'rgba(230, 224, 213, 0.8)'
  ctx.font = '600 19px Inter, system-ui, sans-serif'
  ctx.fillText(label, 130, 96)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Generates metallic coin face texture with ₹ engraving.
 */
export function createCoinFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!

  const rad = ctx.createRadialGradient(105, 95, 15, 128, 128, 128)
  rad.addColorStop(0, '#FFF5D6')
  rad.addColorStop(0.55, '#E4C16B')
  rad.addColorStop(1, '#9E7928')
  ctx.fillStyle = rad
  ctx.fillRect(0, 0, 256, 256)

  ctx.beginPath()
  ctx.arc(128, 128, 106, 0, Math.PI * 2)
  ctx.lineWidth = 5
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.55)'
  ctx.stroke()

  ctx.fillStyle = '#4A3308'
  ctx.font = '900 112px Inter, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('₹', 128, 136)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Soft baked radial shadow disc so we don't need an expensive real-time shadow map pass!
 */
export function createGroundShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124)
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)')
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)')
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
