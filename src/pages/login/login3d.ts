import * as THREE from 'three'
import { REEL_LOOP, TOPICS, clamp, drawReel, ease, lerp } from '../landing/reelArt'
import { LOGICAL_H, LOGICAL_W, addLights, disposeAll, fit, makeBadge, makeBubble, makeCoin, makeHeart, makePhone, makePlay, makeRenderer, makeShadow, mat, paintScreen, studioEnvironment } from '../landing/landing3d'
import type { SceneHandle } from '../landing/landing3d'

/**
 * Drama.money login page: the 3D phone on the left panel.
 * It reuses the parts of the landing page scene (landing/landing3d.ts) and reacts to the form:
 *  - focus 'id': the phone turns a little towards the form.
 *  - focus 'password': the phone turns around and shows its back, so it "looks away" while you type.
 *  - every key press gives the floating heart and spheres a small bounce.
 *  - while logging in the spheres and coins spin faster; on an error the phone shakes once.
 */

export type LoginFocus = 'id' | 'password' | null
export interface LoginInput { mouseX: number; mouseY: number; focus: LoginFocus; pulse: number; loading: boolean; shake: number }

function logoPlate(logo: HTMLImageElement | null) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256
  const c = cv.getContext('2d')!
  const draw = () => {
    c.clearRect(0, 0, 256, 256)
    if (logo && logo.complete && logo.naturalWidth) {
      const s = Math.min(200 / logo.naturalWidth, 200 / logo.naturalHeight), w = logo.naturalWidth * s, h = logo.naturalHeight * s
      c.drawImage(logo, (256 - w) / 2, (256 - h) / 2, w, h)
    }
    tex.needsUpdate = true
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace
  if (logo && !logo.complete) logo.addEventListener('load', draw, { once: true })
  draw()
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }))
  m.rotation.y = Math.PI; m.position.set(0, -0.05, -0.075)
  return m
}

/* Calm, grown-up palette: brand greens, gold, deep teal and blue (no red, pink or orange). */
const TEAL = 0x0f766e, BLUE = 0x2f5fb3, LEAF = 0x2f8f55
const glossy = (color: number) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.1, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 })

/** Swaps the colour of every mesh in `obj` whose material colour is `from` (the landing page's colours) to `to`. */
function recolor<T extends THREE.Object3D>(obj: T, from: number[], to: number): T {
  obj.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || Array.isArray(o.material)) return
    const m = o.material as THREE.MeshPhysicalMaterial
    if (m.color && from.includes(m.color.getHex())) { m.dispose(); o.material = glossy(to) }
  })
  return obj
}
const WARM = [0xff5e7e, 0xff6a3d, 0x7b5cff]

export function createLoginScene(canvas: HTMLCanvasElement, reduced: boolean, logo: HTMLImageElement | null): SceneHandle<LoginInput> {
  const renderer = makeRenderer(canvas), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
  camera.position.set(0, 0, 6.2)
  const env = studioEnvironment(renderer); scene.environment = env; addLights(scene)
  const phone = makePhone(); scene.add(phone.group)
  phone.group.add(logoPlate(logo))
  const shadow = makeShadow(); shadow.scale.set(2.2, 0.9, 1); shadow.position.y = -1.36; scene.add(shadow)

  const floaters = [
    { o: recolor(makeHeart(), WARM, TEAL), p: [-1.12, 0.92, 0.35], sp: 1.1, coin: false, kick: 1 },
    { o: recolor(makeBubble(), WARM, BLUE), p: [-1.3, -0.05, -0.3], sp: 0.8, coin: false, kick: 0.3 },
    { o: recolor(makePlay(), WARM, LEAF), p: [-0.98, -0.9, 0.25], sp: 0.95, coin: false, kick: 0.3 },
    { o: makeBadge(), p: [1.1, 1.0, 0.05], sp: 1.25, coin: false, kick: 0.5 },
    { o: makeCoin(0.24), p: [1.16, -0.48, 0.45], sp: 0.9, coin: true, kick: 0.4 },
    { o: makeCoin(0.18), p: [1.38, -0.04, -0.25], sp: 1.15, coin: true, kick: 0.4 },
  ].map((f, i) => { scene.add(f.o); f.o.scale.setScalar(0); return { ...f, ph: i * 1.7 } })
  const orbs = [glossy(TEAL), mat.gold(), glossy(BLUE), mat.leaf(), mat.gold(), glossy(0x5f8f7a)].map((m, i) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.065 + (i % 3) * 0.025, 32, 24), m); scene.add(o); return o
  })

  let start = -1, last = 0, mx = 0, my = 0, ry = 0, rx = 0, lean = 0, kick = 0, spin = 0, speed = 1
  let lastPulse = -1, lastShake = 0, shakeAt = -10, orbAngle = 0

  return {
    render(now, input) {
      if (start < 0) { start = now; last = now }
      const t = (now - start) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now
      fit(renderer, camera, canvas)
      // The canvas is 1.8x wider than its column (see .stage-3d canvas) so nothing is cut at its edge.
      const colW = canvas.clientWidth / 1.8, ch = Math.max(1, canvas.clientHeight), narrow = colW < 320
      // On tall, narrow columns step the camera back so the phone and its floaters stay inside the column
      camera.position.z = narrow ? 5.3 : Math.max(6.2, (ch * 2.9) / (2 * Math.tan((15 * Math.PI) / 180) * colW))
      const unitPx = ch / (2 * Math.tan((15 * Math.PI) / 180) * camera.position.z)
      // Keep the floaters inside the column so they never cover the text on the left
      const kx = clamp((colW / 2 / unitPx - 0.4) / 1.4, 0.5, 1)
      const intro = reduced ? 1 : ease(t / 1.8)

      // React to the form
      if (input.pulse !== lastPulse) { if (lastPulse >= 0) kick = 1; lastPulse = input.pulse }
      if (input.shake !== lastShake) { shakeAt = t; lastShake = input.shake }
      kick = Math.max(0, kick - dt * 3.2)
      const damp = reduced ? 1 : 1 - Math.exp(-dt * 5)
      mx += (input.mouseX - mx) * 0.05; my += (input.mouseY - my) * 0.05
      const targetRy = input.focus === 'password' ? Math.PI - 0.25 : input.focus === 'id' ? 0.28 : -0.3
      ry += (targetRy - ry) * damp
      rx += ((input.focus ? 0.02 : 0.06) - rx) * damp
      lean += ((input.focus ? 1 : 0) - lean) * damp
      speed += ((input.loading ? 4 : 1) - speed) * damp
      spin += dt * speed
      orbAngle += (reduced ? 0 : dt) * speed
      const shakeK = clamp(1 - (t - shakeAt) / 0.6), shake = reduced ? 0 : Math.sin((t - shakeAt) * 42) * 0.09 * shakeK

      const k = lerp(0.85, 1, intro) * (1 + lean * 0.04)
      phone.group.position.set(shake, lerp(-0.6, 0, intro) + Math.sin(t * 0.9) * (reduced ? 0 : 0.04), lean * 0.15)
      phone.group.rotation.set(rx + my * 0.22, lerp(-Math.PI * 1.4, ry, intro) + mx * 0.45, lerp(0.2, 0.04, intro) - shake * 0.6)
      phone.group.scale.setScalar(k)

      const huddle = 1 - lean * 0.08
      floaters.forEach((f, i) => {
        const local = (t - 0.9 - i * 0.12) / 0.7
        const a = reduced ? 1 : ease(local) * (1 + 0.25 * Math.sin(clamp(local) * Math.PI))
        f.o.position.set(f.p[0] * kx * huddle + mx * 0.25 * (i % 2 ? 1 : -1), f.p[1] * huddle + Math.sin(t * f.sp + f.ph) * (reduced ? 0 : 0.13), f.p[2])
        const rot = reduced ? 0 : t
        f.o.rotation.set(Math.sin(rot * 0.7 + f.ph) * 0.25 + (f.coin ? 1.25 : 0), f.coin ? spin * 1.2 + f.ph : Math.sin(rot * 0.6 + f.ph) * 0.45, Math.cos(rot * 0.5 + f.ph) * 0.15)
        f.o.scale.setScalar(Math.max(0, a) * (narrow ? 0.8 : 1) * (1 + kick * 0.28 * f.kick))
      })
      orbs.forEach((o, i) => {
        const a = orbAngle * (0.45 + i * 0.06) + i * 1.05, r = 1.22 + (i % 2) * 0.18
        o.position.set(Math.cos(a) * r * kx, Math.sin(a * 1.3 + i) * 0.9, Math.sin(a) * 0.9)
        o.scale.setScalar(clamp(reduced ? 1 : (t - 1.4 - i * 0.1) / 0.6) * (1 + kick * 0.5))
      })

      const rt = reduced ? 4.6 : t
      paintScreen(phone, (c) => drawReel(c, TOPICS[Math.floor((reduced ? 0 : t) / REEL_LOOP) % TOPICS.length], rt, LOGICAL_W, LOGICAL_H, true))
      renderer.render(scene, camera)
    },
    dispose: () => disposeAll(scene, renderer, env),
  }
}
