import * as THREE from 'three'
import { REEL_LOOP, TOPICS, clamp, drawReel, drawStep, ease, lerp, smooth } from './reelArt'

/**
 * Drama.money landing page: the two three.js scenes.
 *  - Hero: a glossy phone playing reels, with a heart, comment bubble, play tile, approved badge and ₹ coins around it.
 *  - Story: the same phone, turned by scroll through 5 steps (sign up, watch, upload, review, earn).
 * Each scene draws its phone screen on a 2D canvas every frame (see reelArt.ts).
 */

export interface HeroInput { mouseX: number; mouseY: number; scroll: number }
export interface SceneHandle<I> { render: (now: number, input: I) => void; dispose: () => void }

export const SCREEN_W = 540, SCREEN_H = 1170, LOGICAL_W = 360, LOGICAL_H = 780

export function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y)
  return s
}

/** A soft studio environment, so glossy materials have something light to reflect. */
export function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene()
  const room = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0xe9e3d6, side: THREE.BackSide }))
  s.add(room)
  const lamp = (c: number, k: number, x: number, y: number, z: number, w: number, h: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m)
  }
  lamp(0xffffff, 7, 0, 5.5, 3, 8, 2.2); lamp(0xffe6b8, 4, -5.5, 1, 3, 2, 5); lamp(0xc6d6f2, 3.4, 5.5, 0, 2, 2, 5); lamp(0xbfe6e0, 2, 0, -1, -5.5, 6, 3); lamp(0xffffff, 2.5, 0, 0, 6, 4, 1); lamp(0x24372c, 0.6, 0, -5.5, 0, 10, 10)
  const pm = new THREE.PMREMGenerator(renderer)
  const tex = pm.fromScene(s, 0.035).texture
  pm.dispose()
  s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } })
  return tex
}

export function makeRenderer(canvas: HTMLCanvasElement) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  r.outputColorSpace = THREE.SRGBColorSpace
  r.toneMapping = THREE.ACESFilmicToneMapping
  r.toneMappingExposure = 1.05
  return r
}

export function addLights(scene: THREE.Scene) {
  scene.add(new THREE.AmbientLight(0xffffff, 0.35))
  const d = new THREE.DirectionalLight(0xfff6e6, 1.6); d.position.set(3, 5, 4); scene.add(d)
  const d2 = new THREE.DirectionalLight(0xdff3e6, 0.5); d2.position.set(-4, 1, 2); scene.add(d2)
}

export const mat = {
  body: () => new THREE.MeshPhysicalMaterial({ color: 0x1f3328, metalness: 0.55, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.12 }),
  gold: () => new THREE.MeshPhysicalMaterial({ color: 0xd9a93f, metalness: 1, roughness: 0.22, clearcoat: 0.6 }),
  leaf: () => new THREE.MeshPhysicalMaterial({ color: 0x2f8f55, metalness: 0.1, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
  pink: () => new THREE.MeshPhysicalMaterial({ color: 0x0f766e, metalness: 0.05, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
  cream: () => new THREE.MeshPhysicalMaterial({ color: 0xf6f1e6, metalness: 0, roughness: 0.35, clearcoat: 0.8 }),
  violet: () => new THREE.MeshPhysicalMaterial({ color: 0x2f5fb3, metalness: 0.05, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
  coral: () => new THREE.MeshPhysicalMaterial({ color: 0xd9a93f, metalness: 0.6, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
  sky: () => new THREE.MeshPhysicalMaterial({ color: 0x3b7fc4, metalness: 0.05, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
  ink: () => new THREE.MeshPhysicalMaterial({ color: 0x24372c, metalness: 0.2, roughness: 0.3, clearcoat: 0.8 }),
}

export interface Phone { group: THREE.Group; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture }

export function makePhone(): Phone {
  const group = new THREE.Group(), W = 1, H = 2.06
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedRect(W, H, 0.17), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 6, curveSegments: 20 }), mat.body())
  body.geometry.center(); group.add(body)
  const sw = W - 0.08, shh = H - 0.08
  const sg = new THREE.ShapeGeometry(roundedRect(sw, shh, 0.14), 20)
  const pos = sg.attributes.position, uv = sg.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + sw / 2) / sw, (pos.getY(i) + shh / 2) / shh)
  const cv = document.createElement('canvas'); cv.width = SCREEN_W; cv.height = SCREEN_H
  const ctx = cv.getContext('2d')
  if (!ctx) throw new Error('2D canvas unavailable')
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4
  const screen = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.z = 0.071; group.add(screen)
  const glass = new THREE.Mesh(sg, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0, metalness: 0, clearcoat: 1 })); glass.position.z = 0.074; group.add(glass)
  const island = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.17, 6, 12), new THREE.MeshBasicMaterial({ color: 0x050a07 }))
  island.rotation.z = Math.PI / 2; island.position.set(0, H / 2 - 0.12, 0.076); group.add(island)
  ;[[0.543, 0.45, 0.2], [0.543, 0.15, 0.12], [-0.543, 0.4, 0.16]].forEach(([x, y, h]) => {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, h, 4, 8), mat.body()); b.position.set(x, y, 0); group.add(b)
  })
  const cam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 32), mat.ink()); cam.rotation.x = Math.PI / 2; cam.position.set(-0.28, 0.78, -0.075); group.add(cam)
  return { group, ctx, tex }
}

let coinFace: THREE.CanvasTexture | null = null
function coinTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256
  const c = cv.getContext('2d')!
  const g = c.createRadialGradient(100, 90, 10, 128, 128, 128); g.addColorStop(0, '#fff1c2'); g.addColorStop(0.6, '#e2b24c'); g.addColorStop(1, '#b98a2c')
  c.fillStyle = g; c.fillRect(0, 0, 256, 256)
  c.strokeStyle = 'rgba(120,80,10,.45)'; c.lineWidth = 10; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.stroke()
  c.fillStyle = '#7a5410'; c.font = '800 140px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₹', 128, 138)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  return t
}
export function makeCoin(r = 0.22) {
  coinFace = coinFace || coinTexture()
  const face = new THREE.MeshPhysicalMaterial({ map: coinFace, metalness: 0.85, roughness: 0.28, clearcoat: 0.6 })
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.22, 48), [mat.gold(), face, face])
}
export function makeHeart() {
  const s = new THREE.Shape()
  s.moveTo(5, 5); s.bezierCurveTo(5, 5, 4, 0, 0, 0); s.bezierCurveTo(-6, 0, -6, 7, -6, 7); s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19)
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7); s.bezierCurveTo(16, 7, 16, 0, 10, 0); s.bezierCurveTo(7, 0, 5, 5, 5, 5)
  const g = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelThickness: 2, bevelSize: 2, bevelSegments: 8, curveSegments: 24 }); g.center()
  const m = new THREE.Mesh(g, mat.gold()); m.scale.setScalar(0.022); m.rotation.z = Math.PI
  const w = new THREE.Group(); w.add(m)
  return w
}
export function makePlay() {
  const g = new THREE.Group()
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedRect(0.56, 0.56, 0.16), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 5, curveSegments: 12 }), mat.leaf())
  b.geometry.center(); g.add(b)
  const s = new THREE.Shape(); s.moveTo(-0.09, -0.13); s.lineTo(0.15, 0); s.lineTo(-0.09, 0.13); s.closePath()
  const tr = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3 }), mat.cream())
  tr.position.z = 0.06; g.add(tr)
  return g
}
export function makeBadge() {
  const g = new THREE.Group()
  const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 48), mat.leaf()); d.rotation.x = Math.PI / 2; g.add(d)
  const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.12, 0, 0.06), new THREE.Vector3(-0.03, -0.09, 0.06), new THREE.Vector3(0.14, 0.1, 0.06)], false, 'catmullrom', 0)
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 20, 0.032, 10, false), mat.cream()))
  return g
}
export function makeBubble() {
  const g = new THREE.Group()
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedRect(0.66, 0.46, 0.2), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 5, curveSegments: 14 }), mat.violet())
  b.geometry.center(); g.add(b)
  const tl = new THREE.Shape(); tl.moveTo(-0.2, -0.2); tl.lineTo(-0.28, -0.34); tl.lineTo(-0.06, -0.2)
  const tm = new THREE.Mesh(new THREE.ExtrudeGeometry(tl, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.02, bevelSegments: 3 }), mat.violet()); tm.position.z = -0.03; g.add(tm)
  ;[-0.15, 0, 0.15].forEach((x) => { const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), mat.cream()); dot.position.set(x, 0, 0.08); g.add(dot) })
  return g
}
export function makeShadow() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128
  const c = cv.getContext('2d')!
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(36,55,44,.55)'); g.addColorStop(1, 'rgba(36,55,44,0)')
  c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  return m
}

/** Matches the renderer to the canvas's CSS size; returns its aspect ratio. */
export function fit(renderer: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, canvas: HTMLCanvasElement) {
  const r = canvas.getBoundingClientRect(), w = Math.max(1, Math.floor(r.width)), h = Math.max(1, Math.floor(r.height))
  const size = renderer.getSize(new THREE.Vector2())
  if (size.x !== w || size.y !== h) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
  return w / h
}

export function disposeAll(scene: THREE.Scene, renderer: THREE.WebGLRenderer, env: THREE.Texture) {
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    o.geometry.dispose()
    const ms: THREE.Material[] = Array.isArray(o.material) ? o.material : [o.material]
    ms.forEach((m) => { const map = (m as THREE.MeshBasicMaterial).map; if (map) map.dispose(); m.dispose() })
  })
  env.dispose()
  if (coinFace) { coinFace.dispose(); coinFace = null }
  renderer.dispose()
}

export function paintScreen(phone: Phone, draw: (c: CanvasRenderingContext2D) => void) {
  const s = SCREEN_W / LOGICAL_W
  phone.ctx.setTransform(s, 0, 0, s, 0, 0)
  draw(phone.ctx)
  phone.tex.needsUpdate = true
}

/* ------------------------------------------------------------------ hero */

export function createHeroScene(canvas: HTMLCanvasElement, reduced: boolean): SceneHandle<HeroInput> {
  const renderer = makeRenderer(canvas), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
  camera.position.set(0, 0, 6.3)
  const env = studioEnvironment(renderer); scene.environment = env; addLights(scene)
  const phone = makePhone(); scene.add(phone.group)
  const shadow = makeShadow(); shadow.scale.set(2.2, 0.9, 1); shadow.position.y = -1.38; scene.add(shadow)
  const floaters = [
    { o: makeHeart(), p: [-1.15, 0.95, 0.35], sp: 1.1, coin: false },
    { o: makeBubble(), p: [-1.35, 0.05, -0.3], sp: 0.8, coin: false },
    { o: makePlay(), p: [-1.0, -0.85, 0.25], sp: 0.95, coin: false },
    { o: makeBadge(), p: [1.12, 1.02, 0.05], sp: 1.25, coin: false },
    { o: makeCoin(0.24), p: [1.18, -0.45, 0.45], sp: 0.9, coin: true },
    { o: makeCoin(0.19), p: [1.42, -0.02, -0.25], sp: 1.15, coin: true },
    { o: makeCoin(0.16), p: [0.95, -1.0, -0.1], sp: 1.3, coin: true },
  ].map((f, i) => { scene.add(f.o); f.o.scale.setScalar(0); return { ...f, ph: i * 1.7 } })
  const orbs = [mat.sky(), mat.pink(), mat.violet(), mat.gold(), mat.leaf()].map((m, i) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.07 + (i % 3) * 0.025, 32, 24), m); scene.add(o); return o })
  const reels = TOPICS.slice(0, 5)
  let start = -1, mx = 0, my = 0

  return {
    render(now, input) {
      if (start < 0) start = now
      const t = (now - start) / 1000, narrow = fit(renderer, camera, canvas) < 0.95
      mx += (input.mouseX - mx) * 0.05; my += (input.mouseY - my) * 0.05
      const sp = input.scroll, intro = reduced ? 1 : ease(t / 1.8)
      const k = narrow ? 0.92 : 1, kx = narrow ? 0.56 : 1
      camera.position.z = narrow ? 5.6 : 6.3
      phone.group.position.set(0, lerp(-0.6, 0, intro) + Math.sin(t * 0.9) * 0.04 + sp * 0.6, 0)
      phone.group.rotation.set(0.06 + my * 0.25 + sp * 0.5, lerp(-Math.PI * 1.4, -0.32, intro) + mx * 0.5 + sp * 0.9, lerp(0.2, 0.04, intro))
      phone.group.scale.setScalar(k * lerp(0.85, 1, intro))
      ;(shadow.material as THREE.MeshBasicMaterial).opacity = 0.9 - sp
      floaters.forEach((f, i) => {
        const local = (t - 0.9 - i * 0.12) / 0.7
        const a = reduced ? 1 : ease(local) * (1 + 0.25 * Math.sin(clamp(local) * Math.PI))
        const spread = 1 + sp * 1.4
        f.o.position.set(f.p[0] * kx * spread + mx * 0.25 * (i % 2 ? 1 : -1), f.p[1] * (narrow ? 0.9 : 1) * spread + Math.sin(t * f.sp + f.ph) * 0.13, f.p[2])
        f.o.rotation.set(Math.sin(t * 0.7 + f.ph) * 0.25 + (f.coin ? 1.25 : 0), f.coin ? t * 1.2 + f.ph : Math.sin(t * 0.6 + f.ph) * 0.45, Math.cos(t * 0.5 + f.ph) * 0.15)
        f.o.scale.setScalar(Math.max(0, a) * (narrow ? 0.72 : 1))
      })
      orbs.forEach((o, i) => {
        const a = (reduced ? 0 : t) * (0.45 + i * 0.06) + i * 1.26, r = (narrow ? 0.95 : 1.25) + (i % 2) * 0.18
        o.position.set(Math.cos(a) * r * kx, Math.sin(a * 1.3 + i) * 0.9 + sp * 0.8, Math.sin(a) * 0.9)
        o.scale.setScalar(clamp(reduced ? 1 : (t - 1.4 - i * 0.1) / 0.6))
      })
      const rt = reduced ? 4.6 : t
      paintScreen(phone, (c) => drawReel(c, reels[Math.floor((reduced ? 0 : t) / REEL_LOOP) % reels.length], rt, LOGICAL_W, LOGICAL_H, true))
      renderer.render(scene, camera)
    },
    dispose: () => disposeAll(scene, renderer, env),
  }
}

/* ------------------------------------------------------------------ story */

const KEYFRAMES = [
  { ry: -0.42, rx: 0.08, x: 0, z: 0 },
  { ry: 0.36, rx: 0.04, x: 0.05, z: 0.2 },
  { ry: -0.3, rx: 0.14, x: -0.05, z: 0 },
  { ry: 0.42, rx: 0.06, x: 0, z: 0.1 },
  { ry: -0.28, rx: 0.1, x: -0.42, z: 0 },
]

/** `chapter` runs from 0 (sign up) to 4 (earn); fractions blend between steps. */
export function createStoryScene(canvas: HTMLCanvasElement, reduced: boolean, logo: HTMLImageElement | null): SceneHandle<{ chapter: number; compact: boolean }> {
  const renderer = makeRenderer(canvas), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
  camera.position.set(0, 0, 7.4)
  const env = studioEnvironment(renderer); scene.environment = env; addLights(scene)
  const phone = makePhone(); scene.add(phone.group)
  const shadow = makeShadow(); shadow.scale.set(2.4, 1.1, 1); shadow.position.y = -1.5; scene.add(shadow)
  const hearts = [0, 1, 2, 3].map(() => { const h = makeHeart(); scene.add(h); return h })
  const upTile = makePlay(); scene.add(upTile)
  const badge = makeBadge(); scene.add(badge)
  const bubble = makeBubble(); scene.add(bubble)
  const coins = Array.from({ length: 10 }, () => { const m = makeCoin(0.2); scene.add(m); return m })
  const spare = document.createElement('canvas'); spare.width = SCREEN_W; spare.height = SCREEN_H
  const spareCtx = spare.getContext('2d')!
  let start = -1

  return {
    render(now, { chapter, compact }) {
      if (start < 0) start = now
      const t = reduced ? 2 : (now - start) / 1000
      fit(renderer, camera, canvas)
      camera.position.z = compact ? 5.2 : 7.4
      const cf = clamp(chapter, 0, 4), a = Math.floor(cf), b = Math.min(4, a + 1), frac = cf - a
      const f = smooth((frac - 0.25) / 0.5), A = KEYFRAMES[a], B = KEYFRAMES[b]
      phone.group.position.set(lerp(A.x, B.x, f), Math.sin(t * 0.9) * 0.03, lerp(A.z, B.z, f))
      phone.group.rotation.set(lerp(A.rx, B.rx, f), lerp(A.ry, B.ry, f) + Math.sin(t * 0.4) * 0.03, 0)
      const vis = (c: number) => smooth(1 - Math.abs(cf - c) * 1.6)
      hearts.forEach((h, i) => {
        const q = (t * 0.35 + i * 0.25) % 1
        h.position.set(0.55 + i * 0.12, -0.4 + q * 1.8, 0.5 + i * 0.05)
        h.scale.setScalar(vis(1) * (0.6 + 0.25 * Math.sin(q * Math.PI)))
        h.rotation.set(0, Math.sin(t + i) * 0.4, Math.sin(t * 0.8 + i) * 0.2)
      })
      bubble.position.set(-1.05, 0.75 + Math.sin(t) * 0.05, 0.2); bubble.scale.setScalar(vis(1)); bubble.rotation.set(0.1, 0.3 + Math.sin(t * 0.6) * 0.2, 0)
      upTile.position.set(-1.0, lerp(-0.8, 0.4, clamp((cf - 1.6) * 1.2)), 0.3); upTile.scale.setScalar(vis(2)); upTile.rotation.set(Math.sin(t * 0.7) * 0.2, 0.4 + Math.sin(t * 0.5) * 0.3, 0)
      badge.position.set(1.0, 0.8 + Math.sin(t * 1.1) * 0.05, 0.3); badge.scale.setScalar(vis(3) * (1 + 0.08 * Math.sin(t * 3))); badge.rotation.set(0, Math.sin(t * 0.8) * 0.5 - 0.2, 0)
      coins.forEach((m, i) => {
        const d = clamp((cf - 3.4) * 2.2 - i * 0.09), land = ease(d)
        m.position.set((i % 2 ? 0.62 : 0.74) + (i % 3) * 0.02, lerp(2.6, -1.3 + i * 0.052, land), 0.35)
        m.rotation.set(lerp(0, Math.PI / 2 + 0.02 * (i % 3), land) + (1 - land) * t * 3, 0, (1 - land) * t * 2)
        m.scale.setScalar(d > 0 && cf >= 3.3 ? 1 : 0)
      })
      const progress = (i: number) => clamp(cf - i + 0.5)
      paintScreen(phone, (c) => {
        drawStep(c, a, t, progress(a), LOGICAL_W, LOGICAL_H, logo)
        const fs = smooth((frac - 0.42) / 0.16)
        if (fs > 0 && b !== a) {
          const s = SCREEN_W / LOGICAL_W
          spareCtx.setTransform(s, 0, 0, s, 0, 0)
          drawStep(spareCtx, b, t, progress(b), LOGICAL_W, LOGICAL_H, logo)
          c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = fs; c.drawImage(spare, 0, 0); c.restore()
        }
      })
      renderer.render(scene, camera)
    },
    dispose: () => disposeAll(scene, renderer, env),
  }
}
