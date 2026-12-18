import * as THREE from 'three'

/**
 * Drama.money welcome intro: the 3D layer.
 *
 * Everything on screen is a pure function of the clock `t` (seconds, 0 to INTRO_TOTAL_SECONDS),
 * so pause, replay and skip are just "set t". `rt` is real time, used only for idle floating.
 *
 * Story: logo rises (0-2.1) -> ring of Telugu reels (2.1-4.6) -> phone uploads and gets a video
 * approved (4.6-7.6) -> earnings and rupee coins (7.6-10.6) -> logo returns (10.6-12.6) -> brand (12.6-end).
 */
export const INTRO_TOTAL_SECONDS = 14.2
export const INTRO_CHAPTERS: ReadonlyArray<readonly [number, number]> = [
  [0, 2.1],
  [2.1, 4.6],
  [4.6, 7.6],
  [7.6, 10.6],
  [10.6, 12.6],
  [12.6, INTRO_TOTAL_SECONDS],
]

export interface IntroController {
  /** Call when the stage changes size. */
  resize: (width: number, height: number) => void
  /** Sizes the end logo to sit right above the brand text; returns the text block's top in px. */
  layoutBrand: (brandHeight: number) => number
  renderAt: (t: number, realSeconds: number) => void
  dispose: () => void
}

/* ---------- easing ---------- */
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
export const easeOut = (x: number) => 1 - (1 - x) ** 3
export const easeBack = (x: number) => {
  const c = 1.6
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k

const FONT = '"Drama Telugu", "Noto Sans Telugu", "Nirmala UI", sans-serif'
const HALF_VIEW = Math.tan((17.5 * Math.PI) / 180) * 9 // half the visible height at z = 0

/* Sample reels for the ring. Titles follow the website's demo feed. */
const REELS: Array<[string, string, number]> = [
  ['HR రౌండ్ మొదటి ప్రశ్న', 'Interview', 150],
  ['గ్రూప్ 2 పాలిటీ', 'Govt exams', 35],
  ['Excel VLOOKUP', 'Skills', 190],
  ['ఫ్రెషర్ రెజ్యూమ్', 'Resume', 345],
  ['వాక్-ఇన్ డ్రైవ్స్', 'Private jobs', 15],
  ['క్యాంపస్ చెక్‌లిస్ట్', 'Freshers', 160],
  ['SQL బేసిక్స్', 'Skills', 200],
  ['Spoken English', 'English', 30],
  ['Bank exam maths', 'Banking', 145],
  ['Why hire you?', 'Interview', 350],
]

/* ---------- geometry helpers ---------- */
const V = (x: number, y: number) => new THREE.Vector2(x, y)

function roundedPolygon(points: THREE.Vector2[], radius: number) {
  const shape = new THREE.Shape()
  const n = points.length
  for (let i = 0; i < n; i++) {
    const p = points[i]
    const prev = points[(i + n - 1) % n]
    const next = points[(i + 1) % n]
    const p1 = prev.clone().sub(p).normalize().multiplyScalar(radius).add(p)
    const p2 = next.clone().sub(p).normalize().multiplyScalar(radius).add(p)
    if (i === 0) shape.moveTo(p1.x, p1.y)
    else shape.lineTo(p1.x, p1.y)
    shape.quadraticCurveTo(p.x, p.y, p2.x, p2.y)
  }
  return shape
}

const roundRect = (w: number, h: number, r: number) =>
  roundedPolygon([V(-w / 2, -h / 2), V(w / 2, -h / 2), V(w / 2, h / 2), V(-w / 2, h / 2)], r)

function flatWithUV(shape: THREE.Shape) {
  const geo = new THREE.ShapeGeometry(shape, 16)
  geo.computeBoundingBox()
  const bb = geo.boundingBox!
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y))
  }
  return geo
}

function canvas2d(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

function canvasTexture(c: HTMLCanvasElement, anisotropy = 4) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = anisotropy
  return t
}

function reelTexture([caption, tag, hue]: [string, string, number]) {
  const [c, x] = canvas2d(300, 534)
  const g = x.createLinearGradient(0, 0, 300, 534)
  g.addColorStop(0, `hsl(${hue} 55% 40%)`)
  g.addColorStop(1, `hsl(${hue + 30} 60% 12%)`)
  x.fillStyle = g
  x.fillRect(0, 0, 300, 534)
  const r = x.createRadialGradient(150, 190, 10, 150, 190, 150)
  r.addColorStop(0, `hsla(${hue},80%,72%,.6)`)
  r.addColorStop(1, 'transparent')
  x.fillStyle = r
  x.fillRect(0, 0, 300, 534)
  x.fillStyle = `hsla(${hue},40%,10%,.9)`
  x.beginPath()
  x.arc(150, 190, 46, 0, 7)
  x.fill()
  x.beginPath()
  x.ellipse(150, 330, 92, 80, 0, Math.PI, 0)
  x.lineTo(242, 370)
  x.lineTo(58, 370)
  x.fill()
  const shade = x.createLinearGradient(0, 300, 0, 534)
  shade.addColorStop(0, 'transparent')
  shade.addColorStop(1, 'rgba(0,0,0,.85)')
  x.fillStyle = shade
  x.fillRect(0, 300, 300, 234)
  x.fillStyle = 'rgba(255,255,255,.3)'
  x.fillRect(20, 18, 260, 5)
  x.fillStyle = '#fff'
  x.fillRect(20, 18, 90 + (hue % 120), 5)
  x.font = `700 17px ${FONT}`
  const tw = x.measureText(tag).width
  x.fillStyle = 'rgba(255,255,255,.2)'
  x.beginPath()
  x.roundRect(20, 420, tw + 20, 28, 14)
  x.fill()
  x.fillStyle = '#fff'
  x.fillText(tag, 30, 440)
  x.font = `800 26px ${FONT}`
  x.fillText(caption, 20, 486, 250)
  x.fillStyle = '#ff5e7e'
  x.font = '26px sans-serif'
  x.fillText('♥', 258, 400)
  return canvasTexture(c)
}

function coinTexture() {
  const [c, x] = canvas2d(256, 256)
  const g = x.createRadialGradient(100, 90, 10, 128, 128, 130)
  g.addColorStop(0, '#fff3c4')
  g.addColorStop(0.55, '#e9b949')
  g.addColorStop(1, '#a8721a')
  x.fillStyle = g
  x.fillRect(0, 0, 256, 256)
  x.strokeStyle = 'rgba(120,80,10,.7)'
  x.lineWidth = 10
  x.beginPath()
  x.arc(128, 128, 104, 0, 7)
  x.stroke()
  x.font = '800 150px sans-serif'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillStyle = 'rgba(255,246,210,.8)'
  x.fillText('₹', 131, 135)
  x.fillStyle = '#8a5a0c'
  x.fillText('₹', 128, 131)
  return canvasTexture(c, 1)
}

/* ---------- the phone screen, drawn from the clock ---------- */
function createPhoneScreen() {
  const [canvas, ctx] = canvas2d(585, 1266)
  ctx.scale(1.5, 1.5) // draw in a 390 x 844 phone-sized space
  const texture = canvasTexture(canvas)

  const rr = (x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) => {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fillStyle = fill
    ctx.fill()
  }
  const text = (s: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = 'left') => {
    ctx.font = `${weight} ${size}px ${FONT}`
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(s, x, y)
  }
  const tick = (x: number, y: number, k: number) => {
    ctx.beginPath()
    ctx.arc(x, y, 15, 0, 7)
    ctx.strokeStyle = 'rgba(255,255,255,.25)'
    ctx.lineWidth = 3
    ctx.stroke()
    if (k <= 0) return
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(easeBack(k), easeBack(k))
    ctx.beginPath()
    ctx.arc(0, 0, 16, 0, 7)
    ctx.fillStyle = '#46c27a'
    ctx.fill()
    ctx.strokeStyle = '#03110a'
    ctx.lineWidth = 3.6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-7, 1)
    ctx.lineTo(-2, 6)
    ctx.lineTo(8, -6)
    ctx.stroke()
    ctx.restore()
  }
  const goldFill = (y0: number, y1: number) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1)
    g.addColorStop(0, '#fff1c2')
    g.addColorStop(1, '#e9b949')
    return g
  }

  function draw(t: number) {
    ctx.globalAlpha = 1
    ctx.fillStyle = '#07150d'
    ctx.fillRect(0, 0, 390, 844)
    const upload = seg(t, 4.85, 5.05) * (1 - seg(t, 6.05, 6.25))
    const review = seg(t, 6.2, 6.4) * (1 - seg(t, 7.55, 7.75))
    const earnings = seg(t, 7.7, 7.9)

    if (upload > 0) {
      ctx.globalAlpha = upload
      text('New video', 24, 90, 26, 800, '#fbf6e9')
      const g = ctx.createLinearGradient(24, 110, 366, 500)
      g.addColorStop(0, '#2a7a4c')
      g.addColorStop(1, '#0b2e1b')
      rr(24, 112, 342, 390, 24, g)
      ctx.fillStyle = 'rgba(5,25,14,.9)'
      ctx.beginPath()
      ctx.arc(195, 270, 48, 0, 7)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(195, 420, 96, 84, 0, Math.PI, 0)
      ctx.lineTo(291, 470)
      ctx.lineTo(99, 470)
      ctx.fill()
      rr(44, 134, 302, 40, 12, 'rgba(0,0,0,.4)')
      text('=VLOOKUP(A2, B:C, 2, 0)', 195, 161, 18, 700, '#fff', 'center')
      rr(24, 522, 342, 58, 16, 'rgba(255,255,255,.07)')
      text('Title', 42, 558, 17, 400, '#a9c7b5')
      text('Excel VLOOKUP తెలుగులో', 348, 558, 17, 700, '#fbf6e9', 'right')
      rr(24, 592, 342, 58, 16, 'rgba(255,255,255,.07)')
      text('Category', 42, 628, 17, 400, '#a9c7b5')
      text('Skills', 348, 628, 17, 700, '#fbf6e9', 'right')
      const press = seg(t, 5.7, 5.85) * (1 - seg(t, 5.85, 6))
      const bw = 342 * (1 - 0.04 * press)
      rr(195 - bw / 2, 684, bw, 66, 20, goldFill(690, 750))
      text('Submit for review', 195, 726, 21, 800, '#231800', 'center')
      const tap = seg(t, 5.75, 6.25)
      if (tap > 0 && tap < 1) {
        ctx.beginPath()
        ctx.arc(250, 717, 20 + tap * 70, 0, 7)
        ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - tap)})`
        ctx.fill()
      }
    }

    if (review > 0) {
      ctx.globalAlpha = review
      text('Review in progress', 24, 90, 26, 800, '#fbf6e9')
      const rows: Array<[string, string, number]> = [
        ['AI safety check', 'No copied or unsafe content', 6.45],
        ['Right category', 'Skills', 6.8],
        ['Checked by a person', 'Final decision by our team', 7.15],
      ]
      rows.forEach(([title, sub, at], i) => {
        const y = 120 + i * 96
        rr(24, y, 342, 80, 18, 'rgba(255,255,255,.06)')
        tick(62, y + 40, seg(t, at, at + 0.3))
        text(title, 92, y + 36, 19, 700, '#fbf6e9')
        text(sub, 92, y + 60, 15, 400, '#a9c7b5')
      })
      const k = seg(t, 7.3, 7.6)
      if (k > 0) {
        ctx.save()
        ctx.translate(195, 640)
        ctx.scale(easeBack(k), easeBack(k))
        const g = ctx.createLinearGradient(0, -60, 0, 60)
        g.addColorStop(0, '#24a159')
        g.addColorStop(1, '#136b39')
        rr(-171, -62, 342, 124, 24, g)
        text('Video approved', 0, -6, 28, 800, '#fff', 'center')
        text('Live in the feed now', 0, 26, 16, 500, '#cdebd9', 'center')
        ctx.restore()
      }
    }

    if (earnings > 0) {
      ctx.globalAlpha = earnings
      text('My earnings', 24, 90, 26, 800, '#fbf6e9')
      text('Total earned', 24, 140, 17, 400, '#a9c7b5')
      text('₹' + Math.round(50 * easeOut(seg(t, 8.1, 9))), 24, 214, 72, 800, '#fbf6e9')
      const k = seg(t, 8.2, 8.5)
      if (k > 0) {
        ctx.save()
        ctx.translate(195, 272)
        ctx.scale(easeBack(k), easeBack(k))
        rr(-171, -30, 342, 60, 16, goldFill(-30, 30))
        text('+₹50 added for “Excel VLOOKUP”', 0, 7, 17, 800, '#231800', 'center')
        ctx.restore()
      }
      text('Bonus progress', 24, 350, 17, 400, '#a9c7b5')
      const viewers = 72 + Math.round(28 * easeInOut(seg(t, 9, 10)))
      rr(24, 366, 342, 16, 8, 'rgba(255,255,255,.1)')
      const bar = ctx.createLinearGradient(24, 0, 366, 0)
      bar.addColorStop(0, '#46c27a')
      bar.addColorStop(1, '#e9b949')
      rr(24, 366, (342 * viewers) / 100, 16, 8, bar)
      if (viewers < 100) text(`${viewers} / 100 real viewers`, 24, 412, 17, 400, '#a9c7b5')
      else text('Bonus unlocked', 24, 412, 17, 800, '#e9b949')
      const paid = seg(t, 9.9, 10.2)
      if (paid > 0) {
        ctx.globalAlpha = earnings * paid
        rr(24, 690, 342, 90, 20, 'rgba(70,194,122,.18)')
        tick(64, 735, 1)
        text('Paid to UPI', 96, 730, 21, 800, '#fbf6e9')
        text('After a short waiting period', 96, 756, 15, 400, '#a9c7b5')
      }
    }
    ctx.globalAlpha = 1
    texture.needsUpdate = true
  }

  return { texture, draw }
}

/* ---------- the scene ---------- */
export function createCinematicIntroScene(canvas: HTMLCanvasElement, iconUrl: string): IntroController | null {
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    return null
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60)
  camera.position.set(0, 0, 9)

  /* Studio reflections: a small room of soft light panels, baked into an environment map. */
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new THREE.Scene()
  room.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x0b1d14, side: THREE.BackSide })))
  const lamp = (w: number, h: number, x: number, y: number, z: number, color: number, power: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    )
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  lamp(10, 4, 0, 9, 3, 0xffffff, 4)
  lamp(4, 8, -9, 2, 3, 0xfff0d0, 2.6)
  lamp(4, 8, 9, 0, -1, 0x8fe0b0, 1.6)
  lamp(12, 2, 0, -4, 9, 0xffffff, 1.8)
  lamp(3, 3, 5, 5, 8, 0xffe6a8, 3)
  const envTarget = pmrem.fromScene(room, 0.03)
  scene.environment = envTarget.texture
  scene.add(new THREE.AmbientLight(0xffffff, 0.25))
  const key = new THREE.DirectionalLight(0xfff3dd, 1.6)
  key.position.set(3, 5, 6)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0x7fe0a8, 1.2)
  rim.position.set(-5, 2, -3)
  scene.add(rim)

  /* Hero 1: the real Drama.money icon, given depth by stacking thin slices of the image. */
  const logo = new THREE.Group()
  const iconTex = new THREE.TextureLoader().load(iconUrl)
  iconTex.colorSpace = THREE.SRGBColorSpace
  iconTex.anisotropy = 8
  const IW = 2.5
  const IH = (IW * 194) / 227 // dramaIcon.png is 227 x 194
  const SLICES = 30
  const DEPTH = 0.3
  const iconGeo = new THREE.PlaneGeometry(IW, IH)
  const sideMat = new THREE.MeshStandardMaterial({ map: iconTex, alphaTest: 0.5, color: 0x5d7f66, roughness: 0.45 })
  for (let i = 1; i <= SLICES; i++) {
    const slice = new THREE.Mesh(iconGeo, sideMat)
    slice.position.z = (-i * DEPTH) / SLICES
    logo.add(slice)
  }
  const front = new THREE.Mesh(
    iconGeo,
    new THREE.MeshPhysicalMaterial({ map: iconTex, alphaTest: 0.5, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide }),
  )
  front.position.z = 0.002
  logo.add(front)
  logo.position.z = DEPTH / 2
  const logoWrap = new THREE.Group()
  logoWrap.add(logo)
  scene.add(logoWrap)

  /* Hero 2: a ring of reel cards. */
  const ring = new THREE.Group()
  scene.add(ring)
  const cardGeo = flatWithUV(roundRect(1, 1.78, 0.1))
  const cards = REELS.map((r) => {
    const m = new THREE.Mesh(cardGeo, new THREE.MeshStandardMaterial({ map: reelTexture(r), roughness: 0.45, side: THREE.DoubleSide }))
    ring.add(m)
    return m
  })

  /* Hero 3: the phone. */
  const phone = new THREE.Group()
  scene.add(phone)
  const PW = 1.36
  const PH = 2.84
  const bodyGeo = new THREE.ExtrudeGeometry(roundRect(PW, PH, 0.24), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 5,
    curveSegments: 28,
  })
  bodyGeo.translate(0, 0, -0.06)
  phone.add(new THREE.Mesh(bodyGeo, new THREE.MeshPhysicalMaterial({ color: 0x14181a, metalness: 0.7, roughness: 0.28, clearcoat: 1 })))
  const phoneScreen = createPhoneScreen()
  const screen = new THREE.Mesh(flatWithUV(roundRect(PW - 0.1, PH - 0.1, 0.19)), new THREE.MeshBasicMaterial({ map: phoneScreen.texture, toneMapped: false }))
  screen.position.z = 0.097
  phone.add(screen)
  const notch = new THREE.Mesh(flatWithUV(roundRect(0.36, 0.09, 0.045)), new THREE.MeshBasicMaterial({ color: 0x000000 }))
  notch.position.set(0, PH / 2 - 0.17, 0.099)
  phone.add(notch)

  /* Hero 4: rupee coins. */
  const goldSide = new THREE.MeshStandardMaterial({ color: 0xe7b04a, metalness: 1, roughness: 0.24 })
  const coinFace = new THREE.MeshStandardMaterial({ map: coinTexture(), metalness: 0.85, roughness: 0.3 })
  const coinGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.075, 56)
  const coins = Array.from({ length: 12 }, () => {
    const m = new THREE.Mesh(coinGeo, [goldSide, coinFace, coinFace])
    scene.add(m)
    return m
  })

  /* Soft floor shadow and drifting gold dust. */
  const [shadowCanvas, sx] = canvas2d(128, 128)
  const sg = sx.createRadialGradient(64, 64, 0, 64, 64, 64)
  sg.addColorStop(0, 'rgba(0,0,0,.55)')
  sg.addColorStop(1, 'rgba(0,0,0,0)')
  sx.fillStyle = sg
  sx.fillRect(0, 0, 128, 128)
  const shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat)
  shadow.rotation.x = -Math.PI / 2
  scene.add(shadow)
  const dustGeo = new THREE.BufferGeometry()
  const dustPos = new Float32Array(150 * 3)
  for (let i = 0; i < dustPos.length; i++) dustPos[i] = (Math.random() - 0.5) * [14, 9, 6][i % 3]
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xf2cf7a, size: 0.03, transparent: true, opacity: 0.55, depthWrite: false }))
  scene.add(dust)

  /* Layout: hero sits right of the copy on wide screens, under it on phones. */
  const L = { fx: 2, fy: -0.1, s: 1, bx: 0, by: 1.15, bs: 0.55 }
  let viewH = 1

  function resize(width: number, height: number) {
    const w = Math.max(1, width)
    const h = Math.max(1, height)
    viewH = h
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const wide = w / h >= 1
    Object.assign(
      L,
      wide
        ? { fx: Math.min(2.2, ((HALF_VIEW * w) / h) * 0.4), fy: -0.1, s: 1, bx: 0, by: 1.15, bs: 0.55 }
        : { fx: 0, fy: -1.3, s: Math.min(0.72, (HALF_VIEW * w) / h / 2.1), bx: 0, by: 1.05, bs: 0.42 },
    )
  }

  function layoutBrand(brandHeight: number) {
    const H = viewH
    const top0 = 96
    const gap = -2
    let logoPx = ((IH * L.bs) / (2 * HALF_VIEW)) * H
    const room = H - top0 - 20 - brandHeight - gap
    if (logoPx > room) logoPx = Math.max(56, room)
    L.bs = ((logoPx / H) * 2 * HALF_VIEW) / IH
    const y0 = top0 + Math.max(0, (H - top0 - 20 - (logoPx + gap + brandHeight)) / 2)
    L.by = (0.5 - (y0 + logoPx / 2) / H) * 2 * HALF_VIEW
    return y0 + logoPx + gap
  }

  const tmp = new THREE.Vector3()

  function renderAt(t: number, rt: number) {
    const S = L.s

    /* logo: rise, shrink into the ring, vanish into the phone, return, settle above the brand */
    const rise = easeBack(seg(t, 0.3, 1.5))
    const toRing = easeInOut(seg(t, 2.1, 2.7))
    const gone = easeInOut(seg(t, 4.45, 4.85))
    const back = easeBack(seg(t, 11, 11.8))
    const toBrand = easeInOut(seg(t, 12.6, 13.4))
    let ls = rise * mix(1, 0.55, toRing) * (1 - gone)
    if (t >= 11) ls = back
    ls = mix(ls, L.bs / S, toBrand)
    logoWrap.scale.setScalar(Math.max(1e-4, ls * S))
    logoWrap.position.set(mix(L.fx, L.bx, toBrand), mix(L.fy + (1 - rise) * -1.5 * S, L.by, toBrand) + Math.sin(rt * 1.3) * 0.05 * S, 0)
    logo.rotation.y =
      (1 - rise) * -1.1 +
      (t < 11 ? Math.sin(t * 1.4) * 0.42 : (1 - back) * 1.1 + Math.sin(rt * 0.8) * 0.3 * (1 - toBrand) + Math.sin(rt * 0.7) * 0.22 * toBrand)
    logo.rotation.x = -0.08 + Math.sin(rt * 0.9) * 0.04

    /* reels ring */
    const k = easeOut(seg(t, 2.15, 3)) * (1 - easeInOut(seg(t, 4.2, 4.7)))
    ring.visible = k > 0.001
    ring.position.set(L.fx, L.fy, 0)
    ring.rotation.set(0.22, 0, -0.1)
    ring.scale.setScalar(S)
    const radius = (L.fx ? 2.05 : 2.35) * k
    cards.forEach((c, i) => {
      const a = (i / cards.length) * Math.PI * 2 + t * 0.55
      c.position.set(Math.sin(a) * radius, Math.sin(a * 2 + t) * 0.18, Math.cos(a) * radius)
      c.rotation.set(0, a, 0)
      c.scale.setScalar(Math.max(1e-4, k * (0.8 + 0.2 * Math.cos(a))))
    })

    /* phone */
    const pin = easeBack(seg(t, 4.6, 5.35))
    const pout = easeInOut(seg(t, 10.6, 11.1))
    const earn = easeInOut(seg(t, 7.6, 8.2))
    phone.visible = pin > 0 && pout < 1
    phone.scale.setScalar(S * Math.max(1e-4, mix(0.6, 1, pin)) * (1 - 0.3 * pout))
    phone.position.set(L.fx - (L.fx ? 0.55 : 0.42) * earn * S, L.fy + (1 - pin) * -3 * S - pout * 4 * S + Math.sin(rt * 1.1) * 0.04 * S, 0)
    phone.rotation.set(0.06, mix(-1.2, -0.3, pin) + earn * 0.5 + Math.sin(rt * 0.8) * 0.04, 0)
    if (t > 4.6 && t < 10.9) phoneScreen.draw(t)

    /* coins fly out of the screen, spin, and land in a stack */
    const stackX = L.fx + (L.fx ? 1.15 : 0.62) * S
    const stackY = L.fy - 1.25 * S
    phone.updateMatrixWorld()
    tmp.set(0, 0.3, 0.3).applyMatrix4(phone.matrixWorld)
    coins.forEach((c, i) => {
      const t0 = 7.95 + i * 0.11
      const p = seg(t, t0, t0 + 0.75)
      c.visible = p > 0 && pout < 1
      const e = easeOut(p)
      c.position.set(
        mix(tmp.x, stackX + Math.sin(i * 2.1) * 0.03 * S, e),
        mix(tmp.y, stackY + i * 0.078 * S, e) + Math.sin(p * Math.PI) * 1.3 * S - pout * 4 * S,
        mix(tmp.z, 0.2, e),
      )
      c.rotation.set(mix(Math.PI / 2, 0, e) + (1 - e) * Math.PI * 4, (1 - e) * 2 + i * 0.4, 0)
      c.scale.setScalar(S * (1 - 0.3 * pout))
    })

    /* shadow under the hero */
    const shadowX = t >= 12.6 ? L.bx : earn > 0 && pout < 1 ? mix(L.fx, (L.fx + stackX) / 2 - 0.2 * S, earn) : L.fx
    shadow.position.set(shadowX, L.fy - 1.55 * S, 0)
    const size = (t < 4.6 ? 2.6 * rise : 3.2) * S
    shadow.scale.set(size * 1.5, size * 0.55, 1)
    shadowMat.opacity = (1 - toBrand) * (t < 0.3 ? 0 : 1) * 0.9

    dust.rotation.y = rt * 0.02
    dust.position.y = Math.sin(rt * 0.2) * 0.2

    renderer.render(scene, camera)
  }

  function dispose() {
    const textures = new Set<THREE.Texture>()
    const materials = new Set<THREE.Material>()
    const geometries = new Set<THREE.BufferGeometry>()
    const collect = (root: THREE.Object3D) =>
      root.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (mesh.geometry) geometries.add(mesh.geometry)
        const mats = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : []
        mats.forEach((m) => {
          materials.add(m)
          const map = (m as THREE.MeshStandardMaterial).map
          if (map) textures.add(map)
        })
      })
    collect(scene)
    collect(room)
    textures.forEach((t) => t.dispose())
    materials.forEach((m) => m.dispose())
    geometries.forEach((g) => g.dispose())
    envTarget.dispose()
    pmrem.dispose()
    renderer.dispose()
  }

  return { resize, layoutBrand, renderAt, dispose }
}
