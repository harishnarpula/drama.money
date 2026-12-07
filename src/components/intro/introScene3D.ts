import * as THREE from 'three'
import {
  createBadgeTexture,
  createCoinFaceTexture,
  createCreatorStudioTexture,
  createEarningsCounterOverlay,
  createEarningsStaticTexture,
  createGroundShadowTexture,
  createPhoneChromeTexture,
  createReelsAtlasTexture,
  createThumbnailTexture,
} from './introTextures'
import type { QualityTier } from './introTextures'

export const INTRO_TOTAL_SECONDS = 12.0

export interface AdaptiveProfile {
  tier: QualityTier
  pixelRatio: number
  particleCount: number
  label: string
}

export interface IntroController {
  profile: AdaptiveProfile
  resize: (width: number, height: number) => void
  renderAt: (elapsedSeconds: number) => void
  dispose: () => void
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v))
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

function easeOutCubic(t: number) {
  const x = clamp01(t)
  return 1 - Math.pow(1 - x, 3)
}

function easeInOutCubic(t: number) {
  const x = clamp01(t)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function roundedRectShape(width: number, height: number, radius: number) {
  const shape = new THREE.Shape()
  const x = -width / 2
  const y = -height / 2
  shape.moveTo(x + radius, y)
  shape.lineTo(x + width - radius, y)
  shape.quadraticCurveTo(x + width, y, x + width, y + radius)
  shape.lineTo(x + width, y + height - radius)
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  shape.lineTo(x + radius, y + height)
  shape.quadraticCurveTo(x, y + height, x, y + height - radius)
  shape.lineTo(x, y + radius)
  shape.quadraticCurveTo(x, y, x + radius, y)
  return shape
}

function createNormalizedRoundedPlane(width: number, height: number, radius: number) {
  const geo = new THREE.ShapeGeometry(roundedRectShape(width, height, radius), 12)
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    uv.setXY(i, (x + width / 2) / width, (y + height / 2) / height)
  }
  uv.needsUpdate = true
  return geo
}

/**
 * Selects optimal adaptive WebGL pixelRatio & particle budget so 3D playback stays locked at 60fps
 * without fill-rate bottlenecks on laptops or mobile GPUs.
 */
export function detectQualityProfile(renderer: THREE.WebGLRenderer): AdaptiveProfile {
  const gl = renderer.getContext()
  const maxTex = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 4096
  const nav = navigator as Navigator & {
    deviceMemory?: number
    connection?: { saveData?: boolean; effectiveType?: string }
  }
  const memory = nav.deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency ?? 8
  const saveData = Boolean(nav.connection?.saveData)
  const isSlowNet = nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g'
  const rawDpr = window.devicePixelRatio || 1
  const viewportPixels = window.innerWidth * window.innerHeight

  if (saveData || isSlowNet || memory <= 2 || cores <= 2) {
    return {
      tier: 'balanced',
      pixelRatio: Math.min(rawDpr, 1.15),
      particleCount: 28,
      label: 'Adaptive · Smooth',
    }
  }

  if (maxTex >= 8192 && memory >= 8 && cores >= 6 && viewportPixels <= 2_400_000) {
    return {
      tier: 'ultra',
      pixelRatio: Math.min(rawDpr, 1.5),
      particleCount: 64,
      label: 'Adaptive Ultra 3D',
    }
  }

  return {
    tier: 'high',
    pixelRatio: Math.min(rawDpr, viewportPixels > 1_800_000 ? 1.25 : 1.4),
    particleCount: 44,
    label: 'Adaptive HD 3D',
  }
}

export function createCinematicIntroScene(host: HTMLElement): IntroController | null {
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
  } catch {
    return null
  }

  const profile = detectQualityProfile(renderer)
  renderer.setPixelRatio(profile.pixelRatio)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = false
  renderer.domElement.className = 'block size-full'
  renderer.domElement.setAttribute('aria-hidden', 'true')
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const daylightBg = new THREE.Color(0xf7f3ea)
  const blushBg = new THREE.Color(0xf6e7df)
  const skyBg = new THREE.Color(0xe7f0ef)
  const creamBg = new THREE.Color(0xfffcf5)
  scene.background = daylightBg.clone()

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80)
  camera.position.set(0, 0.1, 8.4)

  // Fast 3-point studio lighting (zero shadow-map pass overhead)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x9aaea1, 2.25)
  scene.add(hemi)

  const keyLight = new THREE.DirectionalLight(0xfff8ec, 2.25)
  keyLight.position.set(4.5, 6.5, 7)
  scene.add(keyLight)

  const emeraldRim = new THREE.PointLight(0x78b99a, 14, 18)
  emeraldRim.position.set(-4.2, 2.0, 2.8)
  scene.add(emeraldRim)

  const warmRim = new THREE.PointLight(0xf29b82, 13, 18)
  warmRim.position.set(4.2, -1.2, 3.0)
  scene.add(warmRim)

  const world = new THREE.Group()
  scene.add(world)

  const texturesToDispose: THREE.Texture[] = []
  const reelsTex = createReelsAtlasTexture(profile.tier)
  const chromeTex = createPhoneChromeTexture()
  const creatorTex = createCreatorStudioTexture(profile.tier)
  const earningsTex = createEarningsStaticTexture(profile.tier)
  const earningsCounter = createEarningsCounterOverlay()
  const shadowTex = createGroundShadowTexture()
  texturesToDispose.push(reelsTex, chromeTex, creatorTex, earningsTex, earningsCounter.texture, shadowTex)

  // ==============================================================
  // 1. HERO 3D SMARTPHONE ASSEMBLY
  // ==============================================================
  const phoneGroup = new THREE.Group()
  world.add(phoneGroup)

  const bodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.88, 3.68, 0.28), {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.035,
    bevelThickness: 0.035,
  })
  bodyGeo.center()
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x29483a,
    metalness: 0.72,
    roughness: 0.26,
  })
  const phoneChassis = new THREE.Mesh(bodyGeo, titaniumMat)
  phoneGroup.add(phoneChassis)

  const sideBtnGeo = new THREE.CapsuleGeometry(0.018, 0.24, 3, 6)
  const sideBtnMat = new THREE.MeshStandardMaterial({ color: 0xc2d4c6, metalness: 0.85, roughness: 0.22 })
  const powerBtn = new THREE.Mesh(sideBtnGeo, sideBtnMat)
  powerBtn.position.set(0.985, 0.35, 0)
  const volUp = new THREE.Mesh(sideBtnGeo, sideBtnMat)
  volUp.position.set(-0.985, 0.55, 0)
  const volDown = new THREE.Mesh(sideBtnGeo, sideBtnMat)
  volDown.position.set(-0.985, 0.18, 0)
  phoneGroup.add(powerBtn, volUp, volDown)

  const bezelGeo = createNormalizedRoundedPlane(1.76, 3.52, 0.24)
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x050806, roughness: 0.18, metalness: 0.1 })
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat)
  bezelMesh.position.z = 0.106
  phoneGroup.add(bezelMesh)

  const screenGeo = createNormalizedRoundedPlane(1.66, 3.38, 0.21)
  const screenMat = new THREE.MeshBasicMaterial({ map: reelsTex })
  const screenMesh = new THREE.Mesh(screenGeo, screenMat)
  screenMesh.position.z = 0.111
  phoneGroup.add(screenMesh)

  // Static phone top chrome overlay (Dynamic Island + Tabs) for Scene 1 scrolling
  const chromeOverlay = new THREE.Mesh(
    screenGeo,
    new THREE.MeshBasicMaterial({ map: chromeTex, transparent: true }),
  )
  chromeOverlay.position.z = 0.1125
  phoneGroup.add(chromeOverlay)

  // Lightweight GPU Upload Progress Bar overlay for Scene 2
  const uploadBarGroup = new THREE.Group()
  uploadBarGroup.position.set(-0.46, -0.68, 0.113)
  const uploadBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.055),
    new THREE.MeshBasicMaterial({ color: 0x10b981 }),
  )
  uploadBarFill.position.x = 0.46
  uploadBarGroup.add(uploadBarFill)
  phoneGroup.add(uploadBarGroup)

  // Lightweight REC pulse dot for Scene 2
  const recDotMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.024, 16),
    new THREE.MeshBasicMaterial({ color: 0xff3b5c }),
  )
  recDotMesh.position.set(-0.576, 1.27, 0.113)
  phoneGroup.add(recDotMesh)

  // Lightweight dynamic ₹ amount plane for Scene 3
  const counterOverlayMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.31),
    new THREE.MeshBasicMaterial({ map: earningsCounter.texture, transparent: true }),
  )
  counterOverlayMesh.position.set(-0.24, 0.88, 0.113)
  phoneGroup.add(counterOverlayMesh)

  // Rear Pro Camera Bump
  const camIslandGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.68, 0.72, 0.14), {
    depth: 0.05,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  })
  camIslandGeo.center()
  const camIsland = new THREE.Mesh(camIslandGeo, titaniumMat)
  camIsland.position.set(-0.42, 1.18, -0.115)
  phoneGroup.add(camIsland)

  const lensRingGeo = new THREE.TorusGeometry(0.11, 0.022, 10, 24)
  const lensGlassGeo = new THREE.CircleGeometry(0.095, 20)
  const lensGlassMat = new THREE.MeshStandardMaterial({ color: 0x0b1f17, metalness: 0.5, roughness: 0.1 })
  ;[
    [-0.56, 1.32],
    [-0.56, 1.04],
    [-0.28, 1.18],
  ].forEach(([lx, ly]) => {
    const ring = new THREE.Mesh(lensRingGeo, sideBtnMat)
    ring.position.set(lx, ly, -0.165)
    const lens = new THREE.Mesh(lensGlassGeo, lensGlassMat)
    lens.rotation.y = Math.PI
    lens.position.set(lx, ly, -0.162)
    phoneGroup.add(ring, lens)
  })

  // Baked soft shadow disc (0.01ms instead of expensive shadowMap)
  const groundShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 4.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  )
  groundShadow.rotation.x = -Math.PI / 2
  groundShadow.position.set(0, -2.35, 0)
  world.add(groundShadow)

  // ==============================================================
  // 2. SCENE 2: 3D STUDIO RING, THUMBNAILS & ENGAGEMENT BADGES
  // ==============================================================
  const studioGroup = new THREE.Group()
  world.add(studioGroup)

  const studioHalo = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.032, 12, 64),
    new THREE.MeshStandardMaterial({
      color: 0xd86f57,
      emissive: 0xf4a08a,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.55,
      transparent: true,
      opacity: 0.85,
    }),
  )
  studioHalo.position.set(0, 0.1, -1.1)
  studioGroup.add(studioHalo)

  const thumbSpecs = [
    { cat: 'INTERVIEW', title: 'HR Round Q&A', views: '18.4K', top: '#2E4C3C', bot: '#121E17' },
    { cat: 'SKILLS', title: 'Excel VLOOKUP', views: '22.1K', top: '#436450', bot: '#182920' },
    { cat: 'GOVT EXAMS', title: 'Group 2 Polity', views: '12.9K', top: '#5D7464', bot: '#1A261F' },
    { cat: 'RESUME', title: 'Fresher Format', views: '9.6K', top: '#7B7364', bot: '#24372C' },
  ]
  const thumbMeshes: THREE.Mesh[] = []
  const thumbGeo = createNormalizedRoundedPlane(0.95, 1.66, 0.12)
  thumbSpecs.forEach((spec) => {
    const tex = createThumbnailTexture(spec.cat, spec.title, spec.views, spec.top, spec.bot)
    texturesToDispose.push(tex)
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1 })
    const card = new THREE.Mesh(thumbGeo, mat)
    studioGroup.add(card)
    thumbMeshes.push(card)
  })

  const badgeSpecs = [
    { icon: '♥', value: '2.4K', label: 'Likes', color: '#E11D48', pos: [-2.1, 0.92, 0.85] as const },
    { icon: '▶', value: '18.4K', label: 'Real Views', color: '#059669', pos: [2.1, 0.72, 0.75] as const },
    { icon: '💬', value: '186', label: 'Comments', color: '#2563EB', pos: [-2.0, -0.78, 0.95] as const },
    { icon: '↗', value: '412', label: 'Shares', color: '#D97706', pos: [2.0, -0.74, 0.9] as const },
  ]
  const badgeGeo = createNormalizedRoundedPlane(1.4, 0.52, 0.12)
  const badgeMeshes: { mesh: THREE.Mesh; basePos: readonly [number, number, number]; phase: number }[] = []
  badgeSpecs.forEach((b, idx) => {
    const tex = createBadgeTexture(b.icon, b.value, b.label, b.color)
    texturesToDispose.push(tex)
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1 })
    const mesh = new THREE.Mesh(badgeGeo, mat)
    mesh.position.set(b.pos[0], b.pos[1], b.pos[2])
    studioGroup.add(mesh)
    badgeMeshes.push({ mesh, basePos: b.pos, phase: idx * 1.4 })
  })

  // ==============================================================
  // 3. SCENE 3: 3D MINTED COINS
  // ==============================================================
  const coinsGroup = new THREE.Group()
  world.add(coinsGroup)

  const coinFaceTex = createCoinFaceTexture()
  texturesToDispose.push(coinFaceTex)
  const coinRimMat = new THREE.MeshStandardMaterial({ color: 0xd9ad4e, metalness: 0.88, roughness: 0.2 })
  const coinFaceMat = new THREE.MeshStandardMaterial({ map: coinFaceTex, metalness: 0.72, roughness: 0.24 })
  const coinGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.06, 28)
  const coinConfigs = [
    { angle: 0.2, radius: 1.85, y: 1.05, speed: 1.2 },
    { angle: 1.0, radius: 2.25, y: 0.35, speed: -1.4 },
    { angle: 1.75, radius: 1.95, y: -0.65, speed: 1.1 },
    { angle: 2.55, radius: 2.35, y: 0.9, speed: -1.2 },
    { angle: 3.35, radius: 1.8, y: -0.15, speed: 1.5 },
    { angle: 4.15, radius: 2.2, y: -1.0, speed: -1.1 },
    { angle: 4.95, radius: 1.9, y: 0.55, speed: 1.3 },
    { angle: 5.75, radius: 2.15, y: -0.5, speed: -1.35 },
  ]
  const coins: { mesh: THREE.Mesh; cfg: (typeof coinConfigs)[number]; idx: number }[] = []
  coinConfigs.forEach((cfg, idx) => {
    const mesh = new THREE.Mesh(coinGeo, [coinRimMat, coinFaceMat, coinFaceMat])
    coinsGroup.add(mesh)
    coins.push({ mesh, cfg, idx })
  })

  // ==============================================================
  // 4. SCENE 4: BRANDING ORBITAL EMBLEM
  // ==============================================================
  const brandGroup = new THREE.Group()
  brandGroup.position.set(0, 0, -1.25)
  world.add(brandGroup)

  const outerBrandRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.028, 12, 84),
    new THREE.MeshStandardMaterial({
      color: 0xd86f57,
      emissive: 0xf1a18d,
      emissiveIntensity: 0.24,
      metalness: 0.6,
      roughness: 0.22,
      transparent: true,
      opacity: 0.8,
    }),
  )
  const innerBrandRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.95, 0.018, 10, 72),
    new THREE.MeshStandardMaterial({
      color: 0x5f806d,
      metalness: 0.65,
      roughness: 0.24,
      transparent: true,
      opacity: 0.7,
    }),
  )
  brandGroup.add(outerBrandRing, innerBrandRing)

  // ==============================================================
  // 5. LIGHTWEIGHT BOKEH PARTICLES
  // ==============================================================
  const pCount = profile.particleCount
  const particleGeo = new THREE.IcosahedronGeometry(0.038, 0)
  const particleMat = new THREE.MeshBasicMaterial({ color: 0x6f8f7c, transparent: true, opacity: 0.32 })
  const particles = new THREE.InstancedMesh(particleGeo, particleMat, pCount)
  const pDummy = new THREE.Object3D()
  const particleSeeds = Array.from({ length: pCount }, (_, i) => ({
    angle: (i / pCount) * Math.PI * 2 + (i % 5) * 0.4,
    radius: 2.6 + (i % 7) * 0.55,
    yBase: ((i % 11) - 5) * 0.52,
    zOffset: -1.8 - (i % 6) * 0.65,
    scale: 0.5 + (i % 4) * 0.22,
    speed: 0.14 + (i % 5) * 0.04,
  }))
  world.add(particles)

  let currentAspect = 16 / 9
  let activeScreenMode: 'reels' | 'creator' | 'earnings' | null = null

  const resize = (width: number, height: number) => {
    if (!width || !height) return
    currentAspect = width / height
    camera.aspect = currentAspect
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(profile.pixelRatio)
    renderer.setSize(width, height, false)
  }

  const renderAt = (elapsedSeconds: number) => {
    const t = Math.max(0, Math.min(INTRO_TOTAL_SECONDS, elapsedSeconds))
    const portraitCompensation = currentAspect < 1 ? Math.min(1.85, 0.94 / Math.max(currentAspect, 0.46)) : 1
    const desktopVisualOffset = currentAspect >= 1.25 ? 1.55 : 0
    world.position.x = desktopVisualOffset

    // S1: 0-2.8 | S2: 2.8-5.6 | S3: 5.6-8.4 | S4: 8.4-10.8 | S5: 10.8-12.0
    const s2Weight = smoothstep(2.55, 3.15, t) * (1 - smoothstep(5.35, 5.9, t))
    const s3Weight = smoothstep(5.35, 5.9, t) * (1 - smoothstep(8.15, 8.7, t))
    const s4Weight = smoothstep(8.15, 8.8, t)
    const s5Progress = smoothstep(10.8, 12.0, t)

    // Switch screen textures cleanly without re-rendering full canvases
    if (t < 2.8 || t >= 8.4) {
      if (activeScreenMode !== 'reels') {
        activeScreenMode = 'reels'
        screenMat.map = reelsTex
        screenMat.needsUpdate = true
      }
      chromeOverlay.visible = true
      uploadBarGroup.visible = false
      recDotMesh.visible = false
      counterOverlayMesh.visible = false

      if (t < 2.8) {
        // Smooth GPU UV vertical scroll through 3 slides (offset.y: 2/3 -> 1/3 -> 0)
        const p = clamp01((t - 0.35) / 2.2)
        const scrollEase = easeInOutCubic(p)
        reelsTex.offset.y = lerp(2 / 3, 0, scrollEase)
      } else {
        reelsTex.offset.y = 0
      }
    } else if (t < 5.6) {
      if (activeScreenMode !== 'creator') {
        activeScreenMode = 'creator'
        screenMat.map = creatorTex
        screenMat.needsUpdate = true
      }
      chromeOverlay.visible = false
      uploadBarGroup.visible = true
      recDotMesh.visible = true
      counterOverlayMesh.visible = false

      const upProg = clamp01((t - 2.85) / 2.0)
      uploadBarFill.scale.x = Math.max(0.05, upProg)
      uploadBarFill.position.x = 0.46 * uploadBarFill.scale.x
      recDotMesh.visible = Math.sin(t * 8) > -0.25
    } else {
      if (activeScreenMode !== 'earnings') {
        activeScreenMode = 'earnings'
        screenMat.map = earningsTex
        screenMat.needsUpdate = true
      }
      chromeOverlay.visible = false
      uploadBarGroup.visible = false
      recDotMesh.visible = false
      counterOverlayMesh.visible = true

      const amtProgress = easeOutCubic(clamp01((t - 5.65) / 2.0))
      earningsCounter.updateAmount(Math.round(1240 * amtProgress))
    }

    // Each chapter gets a subtle daylight tint, keeping the story bright and easy to scan.
    const bgColor = daylightBg
      .clone()
      .lerp(blushBg, smoothstep(2.55, 3.15, t))
      .lerp(skyBg, smoothstep(5.35, 5.9, t))
      .lerp(creamBg, smoothstep(8.15, 8.8, t))
    scene.background = bgColor

    // Camera choreography
    let camX: number
    let camY: number
    let camZ: number

    if (t < 2.8) {
      const p = easeInOutCubic(t / 2.8)
      camX = lerp(-0.6, 0.22, p)
      camY = lerp(0.42, 0.05, p)
      camZ = lerp(7.6, 8.2, p)
    } else if (t < 5.6) {
      const p = easeInOutCubic((t - 2.8) / 2.8)
      camX = lerp(0.22, -0.32, p)
      camY = lerp(0.05, 0.2, p)
      camZ = lerp(8.2, 9.0, p)
    } else if (t < 8.4) {
      const p = easeInOutCubic((t - 5.6) / 2.8)
      camX = lerp(-0.32, 0.14, p)
      camY = lerp(0.2, 0.05, p)
      camZ = lerp(9.0, 8.2, p)
    } else if (t < 10.8) {
      const p = easeOutCubic((t - 8.4) / 2.4)
      camX = lerp(0.14, 0, p)
      camY = lerp(0.05, 0, p)
      camZ = lerp(8.2, 9.2, p)
    } else {
      const p = easeInOutCubic((t - 10.8) / 1.2)
      camX = 0
      camY = lerp(0, 0.12, p)
      camZ = lerp(9.2, 8.6, p)
    }

    camera.position.set(camX, camY, camZ * portraitCompensation)
    camera.lookAt(0, 0.05, 0)

    // Hero Smartphone Animation
    if (t < 2.8) {
      const p = easeOutCubic(t / 1.75)
      const settle = Math.max(0, t - 1.75)
      phoneGroup.visible = true
      phoneGroup.position.set(
        lerp(-1.1, 0, p),
        lerp(-0.4, 0.05, p) + Math.sin(t * 1.8) * 0.05,
        lerp(-1.3, 0.25, p),
      )
      phoneGroup.rotation.set(
        lerp(0.24, 0.03, p),
        lerp(-2.35, 0.18, p) + Math.sin(settle * 1.8) * 0.08,
        lerp(-0.18, -0.04, p),
      )
      phoneGroup.scale.setScalar(lerp(0.88, 1.05, p))
    } else if (t < 5.6) {
      const p = (t - 2.8) / 2.8
      phoneGroup.visible = true
      phoneGroup.position.set(0, Math.sin(t * 1.6) * 0.05, 0.2)
      phoneGroup.rotation.set(0.04, Math.sin(p * Math.PI) * 0.24 - 0.1, 0.03 * Math.cos(t))
      phoneGroup.scale.setScalar(0.96)
    } else if (t < 8.4) {
      const p = easeOutCubic((t - 5.6) / 1.4)
      phoneGroup.visible = true
      phoneGroup.position.set(lerp(0, -0.04, p), Math.sin(t * 1.5) * 0.05, lerp(0.2, 0.42, p))
      phoneGroup.rotation.set(-0.04, lerp(0.2, -0.14, easeInOutCubic((t - 5.6) / 2.8)), -0.03)
      phoneGroup.scale.setScalar(lerp(0.96, 1.05, p))
    } else {
      const p = easeOutCubic((t - 8.4) / 1.25)
      phoneGroup.position.set(0, lerp(0, 0.03, p) + Math.sin(t * 1.25) * 0.025, lerp(0.42, 0.18, p))
      phoneGroup.rotation.set(lerp(-0.04, 0.025, p), lerp(-0.14, 0.13, p), lerp(-0.03, -0.02, p))
      phoneGroup.scale.setScalar(lerp(1.05, 1.08, p))
      phoneGroup.visible = true
    }

    groundShadow.visible = phoneGroup.visible
    ;(groundShadow.material as THREE.MeshBasicMaterial).opacity = phoneGroup.visible ? 0.72 : 0

    // Scene 2: Studio ring, thumbnails, and engagement badges
    studioGroup.visible = s2Weight > 0.01
    if (studioGroup.visible) {
      studioHalo.rotation.z = t * 0.45
      studioHalo.scale.setScalar(lerp(0.7, 1.05, s2Weight))
      ;(studioHalo.material as THREE.MeshStandardMaterial).opacity = s2Weight * 0.85

      thumbMeshes.forEach((card, idx) => {
        const angle = -0.82 + idx * 0.55 + (t - 2.8) * 0.15
        const radius = 2.8
        card.position.set(
          Math.sin(angle) * radius,
          (idx % 2 === 0 ? 0.35 : -0.3) + Math.sin(t * 2 + idx) * 0.08,
          Math.cos(angle) * radius - 2.55,
        )
        card.rotation.y = -angle * 0.72
        card.scale.setScalar(lerp(0.65, 0.92, s2Weight))
        ;(card.material as THREE.MeshBasicMaterial).opacity = s2Weight * 0.94
      })

      badgeMeshes.forEach(({ mesh, basePos, phase }) => {
        mesh.position.set(
          basePos[0] * lerp(0.7, 1.0, s2Weight),
          basePos[1] + Math.sin(t * 2.2 + phase) * 0.09,
          basePos[2],
        )
        mesh.lookAt(camera.position)
        mesh.scale.setScalar(lerp(0.55, 1.0, s2Weight))
        ;(mesh.material as THREE.MeshBasicMaterial).opacity = s2Weight
      })
    }

    // Scene 3: Cascading / orbiting 3D metallic ₹ coins
    coinsGroup.visible = s3Weight > 0.01
    if (coinsGroup.visible) {
      const coinAge = Math.max(0, t - 5.5)
      coins.forEach(({ mesh, cfg, idx }) => {
        const a = cfg.angle + coinAge * 0.78
        const rise = easeOutCubic(clamp01((coinAge - idx * 0.07) / 0.9))
        mesh.position.set(
          Math.cos(a) * cfg.radius * lerp(0.55, 1.0, rise),
          lerp(-2.3, cfg.y, rise) + Math.sin(t * 2.4 + idx) * 0.11,
          Math.sin(a) * 1.1 - 0.15,
        )
        mesh.rotation.set(Math.PI / 2 + Math.sin(t + idx) * 0.35, t * cfg.speed, idx * 0.4)
        mesh.scale.setScalar(s3Weight * rise)
      })
    }

    // Scene 4 & 5: Brand Orbital Emblem expansion
    brandGroup.visible = s4Weight > 0.01
    if (brandGroup.visible) {
      brandGroup.scale.setScalar(lerp(0.68, 0.92, easeOutCubic(s4Weight)))
      outerBrandRing.rotation.x = 0.55 + Math.sin(t * 0.9) * 0.08
      outerBrandRing.rotation.y = t * 0.28
      innerBrandRing.rotation.x = -0.45
      innerBrandRing.rotation.z = -t * 0.38
      ;(outerBrandRing.material as THREE.MeshStandardMaterial).opacity = s4Weight * 0.2
      ;(innerBrandRing.material as THREE.MeshStandardMaterial).opacity = s4Weight * 0.13
    }

    // Bokeh particles
    for (let i = 0; i < pCount; i++) {
      const s = particleSeeds[i]
      const a = s.angle + t * s.speed
      pDummy.position.set(
        Math.cos(a) * s.radius,
        s.yBase + Math.sin(t * 1.2 + i) * 0.2,
        s.zOffset + Math.sin(a * 1.5) * 0.55,
      )
      pDummy.scale.setScalar(s.scale * (1 - s5Progress * 0.85))
      pDummy.updateMatrix()
      particles.setMatrixAt(i, pDummy.matrix)
    }
    particles.instanceMatrix.needsUpdate = true

    renderer.render(scene, camera)
  }

  const dispose = () => {
    texturesToDispose.forEach((tex) => tex.dispose())
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry.dispose()
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        mats.forEach((m) => m.dispose())
      }
    })
    renderer.dispose()
    renderer.domElement.remove()
  }

  return { profile, resize, renderAt, dispose }
}
