import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'

const CHAPTERS = [
  {
    eyebrow: 'A FEED THAT MOVES YOU FORWARD',
    title: 'Short videos. Real progress.',
    copy: 'Discover Telugu reels about jobs, interviews, exams and practical skills—made for the next step in your life.',
    stat: 'Learn in under 3 minutes',
  },
  {
    eyebrow: 'DISCOVER YOUR PEOPLE',
    title: 'Follow skills, not noise.',
    copy: 'Move through useful reels from creators across Telangana and Andhra Pradesh. Save what matters. Skip what does not.',
    stat: 'Career-first discovery',
  },
  {
    eyebrow: 'YOUR KNOWLEDGE HAS VALUE',
    title: 'Record it. Share it.',
    copy: 'Turn one useful idea into a clear vertical reel. Upload from your phone and let the right community find it.',
    stat: 'Simple creator workflow',
  },
  {
    eyebrow: 'TRUSTED CONTENT. CLEAR REWARDS.',
    title: 'Reviewed by people. Rewarded fairly.',
    copy: 'AI helps flag risk, a real moderator decides, and eligible approved reels can unlock creator earnings.',
    stat: 'Transparent from upload to payout',
  },
] as const

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

function smoothstep(start: number, end: number, value: number) {
  const x = clamp01((value - start) / (end - start))
  return x * x * (3 - 2 * x)
}

function lerp(start: number, end: number, amount: number) {
  return start + (end - start) * amount
}

function roundedShape(width: number, height: number, radius: number) {
  const shape = new THREE.Shape()
  const left = -width / 2
  const bottom = -height / 2
  shape.moveTo(left + radius, bottom)
  shape.lineTo(left + width - radius, bottom)
  shape.quadraticCurveTo(left + width, bottom, left + width, bottom + radius)
  shape.lineTo(left + width, bottom + height - radius)
  shape.quadraticCurveTo(left + width, bottom + height, left + width - radius, bottom + height)
  shape.lineTo(left + radius, bottom + height)
  shape.quadraticCurveTo(left, bottom + height, left, bottom + height - radius)
  shape.lineTo(left, bottom + radius)
  shape.quadraticCurveTo(left, bottom, left + radius, bottom)
  return shape
}

function roundedPanel(width: number, height: number, radius: number, depth: number, color: number) {
  const geometry = new THREE.ExtrudeGeometry(roundedShape(width, height, radius), {
    depth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.035,
    bevelThickness: 0.035,
  })
  geometry.center()
  return new THREE.Mesh(
    geometry,
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.24, metalness: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  )
}

function canvasTexture(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (context) draw(context)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function createFallbackReel(top: string, bottom: string, headline: string) {
  return canvasTexture(512, 896, (context) => {
    const gradient = context.createLinearGradient(0, 0, 512, 896)
    gradient.addColorStop(0, top)
    gradient.addColorStop(1, bottom)
    context.fillStyle = gradient
    context.fillRect(0, 0, 512, 896)
    context.fillStyle = 'rgba(255,255,255,.1)'
    context.beginPath()
    context.arc(390, 180, 210, 0, Math.PI * 2)
    context.fill()
    context.fillStyle = '#fffaf2'
    context.font = '700 42px Segoe UI, sans-serif'
    context.fillText(headline, 42, 380)
    context.fillStyle = 'rgba(255,255,255,.72)'
    context.font = '500 24px Segoe UI, sans-serif'
    context.fillText('Useful Telugu reel', 42, 425)
  })
}

function createReelOverlay(category: string, creator: string, caption: string) {
  return canvasTexture(512, 896, (context) => {
    const top = context.createLinearGradient(0, 0, 0, 150)
    top.addColorStop(0, 'rgba(0,0,0,.62)')
    top.addColorStop(1, 'rgba(0,0,0,0)')
    context.fillStyle = top
    context.fillRect(0, 0, 512, 180)
    const bottom = context.createLinearGradient(0, 540, 0, 896)
    bottom.addColorStop(0, 'rgba(0,0,0,0)')
    bottom.addColorStop(1, 'rgba(0,0,0,.82)')
    context.fillStyle = bottom
    context.fillRect(0, 500, 512, 396)

    context.fillStyle = 'rgba(255,255,255,.92)'
    context.font = '700 20px Segoe UI, sans-serif'
    context.fillText('DRAMA.MONEY', 30, 54)
    context.fillStyle = 'rgba(255,255,255,.16)'
    context.beginPath()
    context.roundRect(28, 76, 150, 38, 19)
    context.fill()
    context.fillStyle = '#fff'
    context.font = '700 16px Segoe UI, sans-serif'
    context.fillText(category.toUpperCase(), 47, 101)

    context.fillStyle = '#fff'
    context.beginPath()
    context.arc(55, 754, 25, 0, Math.PI * 2)
    context.fill()
    context.fillStyle = '#24372c'
    context.font = '800 15px Segoe UI, sans-serif'
    context.textAlign = 'center'
    context.fillText(creator.slice(0, 2).toUpperCase(), 55, 760)
    context.textAlign = 'left'
    context.fillStyle = '#fff'
    context.font = '700 19px Segoe UI, sans-serif'
    context.fillText('@' + creator, 92, 760)
    context.font = '600 18px Segoe UI, sans-serif'
    context.fillText(caption, 30, 812)
    context.fillStyle = 'rgba(255,255,255,.72)'
    context.font = '500 15px Segoe UI, sans-serif'
    context.fillText('▶ 18.4K     ♥ 2.4K     ◉ 186', 30, 850)

    context.textAlign = 'center'
    context.font = '700 30px Segoe UI Symbol, sans-serif'
    ;['♡', '◯', '↗', '⌑'].forEach((icon, index) => context.fillText(icon, 462, 570 + index * 70))
    context.textAlign = 'left'
  })
}

function createPhone(posterUrl: string, fallback: THREE.Texture, _overlay: THREE.Texture, textures: THREE.Texture[]) {
  const phone = new THREE.Group()
  phone.add(roundedPanel(1.78, 3.48, 0.28, 0.18, 0x17261e))

  const posterMaterial = new THREE.MeshBasicMaterial({ map: fallback })
  new THREE.TextureLoader().load(
    posterUrl,
    (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 4
      textures.push(texture)
      posterMaterial.map = texture
      posterMaterial.needsUpdate = true
    },
    undefined,
    () => {},
  )
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 3.22), posterMaterial)
  // Keep the screen clearly in front of the solid chassis face. When these planes
  // are nearly coplanar the GPU alternates between them, creating visible flicker.
  screen.position.z = 0.175
  phone.add(screen)

  const island = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.31, 4, 14), new THREE.MeshBasicMaterial({ color: 0x07110c }))
  island.rotation.z = Math.PI / 2
  island.position.set(0, 1.43, 0.185)
  phone.add(island)
  return phone
}

function createLabelTexture(kicker: string, value: string, accent: string) {
  return canvasTexture(640, 220, (context) => {
    context.clearRect(0, 0, 640, 220)
    context.shadowColor = 'rgba(27,42,33,.18)'
    context.shadowBlur = 28
    context.fillStyle = 'rgba(255,253,248,.96)'
    context.beginPath()
    context.roundRect(20, 20, 600, 180, 46)
    context.fill()
    context.shadowBlur = 0
    context.fillStyle = accent
    context.beginPath()
    context.arc(90, 110, 30, 0, Math.PI * 2)
    context.fill()
    context.fillStyle = '#617268'
    context.font = '700 20px Segoe UI, sans-serif'
    context.fillText(kicker.toUpperCase(), 145, 90)
    context.fillStyle = '#20372b'
    context.font = '800 32px Segoe UI, sans-serif'
    context.fillText(value, 145, 135)
  })
}

function floatingLabel(texture: THREE.Texture) {
  return new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.64), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }))
}

export default function HeroScene() {
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef(0)
  const [chapter, setChapter] = useState(0)

  useEffect(() => {
    const section = sectionRef.current
    const host = canvasRef.current
    if (!section || !host) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80)
    camera.position.set(0, 0, 9)

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      host.dataset.webgl = 'unavailable'
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
    renderer.setClearColor(0x000000, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.03
    renderer.domElement.className = 'absolute inset-0 block size-full'
    renderer.domElement.setAttribute('aria-hidden', 'true')
    host.appendChild(renderer.domElement)

    scene.add(new THREE.HemisphereLight(0xffffff, 0x789181, 2.4))
    const keyLight = new THREE.DirectionalLight(0xfff7ec, 2.8)
    keyLight.position.set(4, 6, 8)
    scene.add(keyLight)
    const coralLight = new THREE.PointLight(0xff8b78, 18, 18)
    coralLight.position.set(-4, 1, 4)
    scene.add(coralLight)
    const violetLight = new THREE.PointLight(0x8b72d8, 15, 18)
    violetLight.position.set(4, -1, 3)
    scene.add(violetLight)

    const textures: THREE.Texture[] = []
    const fallbackA = createFallbackReel('#315846', '#111b16', 'INTERVIEW')
    const fallbackB = createFallbackReel('#8b6a54', '#263b30', 'SKILLS')
    const fallbackC = createFallbackReel('#5d5b89', '#1b2b24', 'EXAMS')
    const overlayA = createReelOverlay('Interview', 'srikanth.hr', 'Answer with confidence in 60 seconds')
    const overlayB = createReelOverlay('Skills', 'ravi.skills', 'Excel VLOOKUP made simple')
    const overlayC = createReelOverlay('Govt exams', 'lavanya.prep', 'Group 2 polity quick revision')
    textures.push(fallbackA, fallbackB, fallbackC, overlayA, overlayB, overlayC)

    const world = new THREE.Group()
    scene.add(world)
    const mainPhone = createPhone('/videos/reel-interview.webp', fallbackA, overlayA, textures)
    const leftPhone = createPhone('/videos/reel-skills.webp', fallbackB, overlayB, textures)
    const rightPhone = createPhone('/videos/reel-exams.webp', fallbackC, overlayC, textures)
    world.add(mainPhone, leftPhone, rightPhone)

    const labelTextures = [
      createLabelTexture('Watching now', '18.4K learners', '#e37b67'),
      createLabelTexture('Saved today', '1,280 useful reels', '#7a69c4'),
      createLabelTexture('Upload review', 'Clear · Useful · Telugu', '#4f8a69'),
      createLabelTexture('Creator reward', '₹40 approved', '#d99c36'),
    ]
    textures.push(...labelTextures)
    const labels = labelTextures.map(floatingLabel)
    labels.forEach((label) => world.add(label))

    const rewardGroup = new THREE.Group()
    const coinMaterial = new THREE.MeshStandardMaterial({ color: 0xe0a93f, metalness: 0.72, roughness: 0.22 })
    for (let index = 0; index < 7; index += 1) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.065, 28), coinMaterial)
      coin.rotation.x = Math.PI / 2
      coin.userData.phase = index * 0.8
      rewardGroup.add(coin)
    }
    world.add(rewardGroup)

    const shieldGroup = new THREE.Group()
    const shield = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 16, 64), new THREE.MeshStandardMaterial({ color: 0x4f8a69, metalness: 0.25, roughness: 0.28 }))
    const checkShape = new THREE.Shape()
    checkShape.moveTo(-0.25, 0)
    checkShape.lineTo(-0.06, -0.18)
    checkShape.lineTo(0.29, 0.24)
    checkShape.lineTo(0.2, 0.32)
    checkShape.lineTo(-0.07, 0.02)
    checkShape.lineTo(-0.17, 0.11)
    checkShape.closePath()
    const check = new THREE.Mesh(new THREE.ShapeGeometry(checkShape), new THREE.MeshBasicMaterial({ color: 0xfffdf8 }))
    check.position.z = 0.04
    shieldGroup.add(shield, check)
    world.add(shieldGroup)

    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.025, 10, 100), new THREE.MeshBasicMaterial({ color: 0xc57588, transparent: true, opacity: 0 }))
    ring.rotation.set(1.05, 0.15, 0.15)
    ring.visible = false
    world.add(ring)

    const particleGeometry = new THREE.IcosahedronGeometry(0.042, 0)
    const particleMaterial = new THREE.MeshBasicMaterial({ color: 0x789181, transparent: true, opacity: 0.16 })
    const particles = new THREE.InstancedMesh(particleGeometry, particleMaterial, 38)
    const particleDummy = new THREE.Object3D()
    for (let index = 0; index < 38; index += 1) {
      const angle = (index / 38) * Math.PI * 2
      const radius = 3.2 + (index % 6) * 0.3
      particleDummy.position.set(Math.cos(angle) * radius, ((index % 9) - 4) * 0.48, Math.sin(angle) * 0.7 - 1)
      particleDummy.scale.setScalar(0.55 + (index % 4) * 0.18)
      particleDummy.updateMatrix()
      particles.setMatrixAt(index, particleDummy.matrix)
    }
    world.add(particles)

    let landscape = true
    let pointerX = 0
    let pointerY = 0
    let smoothProgress = 0
    let frame = 0

    const resize = () => {
      const rect = host.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      landscape = rect.width / rect.height >= 1.05
      camera.aspect = rect.width / rect.height
      camera.updateProjectionMatrix()
      renderer.setSize(rect.width, rect.height, false)
    }

    const updateScroll = () => {
      const rect = section.getBoundingClientRect()
      const distance = Math.max(1, rect.height - window.innerHeight)
      const progress = clamp01(-rect.top / distance)
      progressRef.current = reduceMotion ? Math.round(progress * 3) / 3 : progress
      const nextChapter = Math.min(3, Math.floor(progress * 4))
      setChapter((current) => current === nextChapter ? current : nextChapter)
    }

    const pointerMove = (event: PointerEvent) => {
      pointerX = event.clientX / Math.max(1, window.innerWidth) - 0.5
      pointerY = event.clientY / Math.max(1, window.innerHeight) - 0.5
    }

    const render = (now = 0) => {
      smoothProgress += (progressRef.current - smoothProgress) * (reduceMotion ? 1 : 0.075)
      const progress = smoothProgress
      const time = now * 0.001
      const sceneTwo = smoothstep(0.18, 0.32, progress)
      const sceneThree = smoothstep(0.42, 0.58, progress)
      const sceneFour = smoothstep(0.68, 0.84, progress)
      const visualX = landscape ? 1.9 : 0
      const visualY = landscape ? 0 : -0.72

      world.position.x = visualX
      world.position.y = visualY
      world.rotation.y += ((pointerX * 0.12 + progress * 0.18) - world.rotation.y) * 0.045
      world.rotation.x += ((-pointerY * 0.07 - 0.025) - world.rotation.x) * 0.045

      mainPhone.position.set(0, 0, lerp(0.35, 0.55, sceneThree))
      mainPhone.rotation.set(0.015, lerp(-0.08, 0.08, sceneTwo) - sceneFour * 0.04, -0.015)
      mainPhone.scale.setScalar(landscape ? lerp(1, 1.08, sceneFour) : 0.86)
      leftPhone.position.set(lerp(-1.75, -2.05, sceneTwo), lerp(0.12, -0.06, sceneThree), lerp(-1.05, -1.35, sceneFour))
      leftPhone.rotation.set(0.04, 0.3 + sceneTwo * 0.08, -0.07)
      leftPhone.scale.setScalar(lerp(0.55, 0.62, sceneTwo) * (1 - sceneFour * 0.22))
      rightPhone.position.set(lerp(1.75, 2.05, sceneTwo), lerp(-0.08, 0.1, sceneThree), lerp(-1, -1.3, sceneFour))
      rightPhone.rotation.set(-0.03, -0.3 - sceneTwo * 0.08, 0.07)
      rightPhone.scale.setScalar(lerp(0.56, 0.63, sceneTwo) * (1 - sceneFour * 0.22))

      const labelPositions = [[-2.15, 1.45, 0.75], [2.15, 1.25, 0.7], [-2.05, -1.38, 0.9], [2.05, -1.25, 0.95]] as const
      labels.forEach((label, index) => {
        const reveal = index === 0 ? 1 - sceneTwo * 0.8 : index === 1 ? sceneTwo * (1 - sceneThree * 0.65) : index === 2 ? sceneThree * (1 - sceneFour * 0.7) : sceneFour
        const position = labelPositions[index]
        label.position.set(position[0], position[1], position[2])
        label.lookAt(camera.position.x - visualX, camera.position.y - visualY, camera.position.z)
        label.scale.setScalar(Math.max(0.001, reveal * (landscape ? 1 : 0.78)))
        ;(label.material as THREE.MeshBasicMaterial).opacity = reveal
      })

      shieldGroup.visible = false
      rewardGroup.position.set(1.45, 0.05, 1.05)
      rewardGroup.scale.setScalar(Math.max(0.001, sceneFour))
      rewardGroup.children.forEach((coin, index) => {
        const angle = time * 0.65 + index * 0.9
        coin.position.set(Math.cos(angle) * 0.9, Math.sin(angle * 1.3) * 1.15, Math.sin(angle) * 0.35)
        coin.rotation.y = time + Number(coin.userData.phase)
      })

      particles.rotation.z = progress * 0.12
      camera.position.z = landscape ? lerp(8.8, 8.25, sceneFour) : 10.3
      camera.lookAt(0, -0.05, 0)
      renderer.render(scene, camera)
      frame = window.requestAnimationFrame(render)
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)
    window.addEventListener('scroll', updateScroll, { passive: true })
    window.addEventListener('pointermove', pointerMove, { passive: true })
    resize()
    updateScroll()
    render()

    return () => {
      window.cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      window.removeEventListener('scroll', updateScroll)
      window.removeEventListener('pointermove', pointerMove)
      textures.forEach((texture) => texture.dispose())
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh) {
          object.geometry.dispose()
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          materials.forEach((material) => material.dispose())
        }
      })
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <section ref={sectionRef} className="relative h-[440svh]" aria-label="How Drama Money works">
      <div className="sticky top-0 h-svh overflow-hidden bg-[#F8F4EC]">
        <div aria-hidden="true" className="absolute inset-0 transition-colors duration-700" style={{ background: [
          'radial-gradient(circle at 78% 22%,rgba(255,177,145,.36),transparent 31%),linear-gradient(135deg,#fffaf2,#edf4ef)',
          'radial-gradient(circle at 80% 24%,rgba(135,110,211,.24),transparent 32%),linear-gradient(135deg,#fbf8f2,#eef0f8)',
          'radial-gradient(circle at 78% 26%,rgba(79,138,105,.25),transparent 34%),linear-gradient(135deg,#fffaf2,#e9f2ec)',
          'radial-gradient(circle at 78% 25%,rgba(224,169,63,.24),transparent 32%),linear-gradient(135deg,#fffaf2,#f3eee1)',
        ][chapter] }} />
        <div aria-hidden="true" className="absolute inset-0 opacity-35 [background-image:radial-gradient(rgba(36,55,44,.14)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(to_right,transparent,black)]" />
        <div ref={canvasRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

        <div className="pointer-events-none relative z-10 mx-auto flex h-full w-full max-w-7xl items-start px-5 pb-24 pt-24 sm:px-8 sm:pt-28 lg:items-center lg:px-10 lg:pb-16 lg:pt-20">
          <div className="relative min-h-[370px] w-full max-w-lg sm:min-h-[410px] lg:min-h-[430px] lg:max-w-[34rem]">
            {CHAPTERS.map((item, index) => (
              <div key={item.eyebrow} aria-hidden={chapter !== index} className={'absolute left-0 top-0 w-full transition-all duration-700 ease-[cubic-bezier(.2,.8,.2,1)] ' + (chapter === index ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-8 opacity-0')}>
                <p className="text-[10px] font-black tracking-[0.22em] text-[#587064] sm:text-xs">{item.eyebrow}</p>
                <h1 className="mt-4 max-w-xl text-[2.4rem] font-black leading-[0.96] tracking-[-0.05em] text-[#1D3327] sm:text-5xl lg:text-[4.55rem]">{item.title}</h1>
                <p className="mt-5 max-w-md text-sm font-medium leading-relaxed text-[#5B6D63] sm:text-base">{item.copy}</p>
                <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#24372C]/10 bg-white/70 px-3.5 py-2 text-[10px] font-extrabold text-[#385344] shadow-sm backdrop-blur-xl">
                  <span className="size-1.5 rounded-full bg-[linear-gradient(135deg,#F58A68,#B85183,#7562C3)]" />{item.stat}
                </span>
                {index === 0 && <div className="mt-7 flex flex-wrap gap-3"><Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-[#203B2C] px-6 py-3 text-sm! font-extrabold! text-white! shadow-[0_16px_35px_rgba(32,59,44,.24)] transition hover:-translate-y-0.5 hover:bg-[#2D513D]">Create free account <span aria-hidden="true">→</span></Link><a href="#videos" className="inline-flex items-center gap-2 rounded-full border border-[#24372C]/12 bg-white/75 px-6 py-3 text-sm! font-bold! text-[#294638]! backdrop-blur-xl transition hover:bg-white">Explore reels</a></div>}
                {index === 3 && <div className="mt-7 flex flex-wrap gap-3"><Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-[#203B2C] px-6 py-3 text-sm! font-extrabold! text-white! shadow-[0_16px_35px_rgba(32,59,44,.24)] transition hover:-translate-y-0.5 hover:bg-[#2D513D]">Join Drama Money <span aria-hidden="true">→</span></Link></div>}
              </div>
            ))}
          </div>
        </div>

        <div className="absolute inset-x-5 bottom-5 z-20 mx-auto flex max-w-7xl items-center gap-3 sm:inset-x-8 lg:inset-x-10">
          <span className="hidden text-[10px] font-black tracking-[0.16em] text-[#3F584B] sm:block">SCROLL TO EXPLORE</span>
          <div className="flex flex-1 gap-1.5">{CHAPTERS.map((item, index) => <span key={item.eyebrow} className="h-1 flex-1 overflow-hidden rounded-full bg-[#24372C]/10"><span className={'block h-full origin-left rounded-full bg-[#355E49] transition-transform duration-500 ' + (index <= chapter ? 'scale-x-100' : 'scale-x-0')} /></span>)}</div>
          <span className="min-w-12 text-right text-[10px] font-black tabular-nums text-[#3F584B]">0{chapter + 1} / 04</span>
        </div>
      </div>
    </section>
  )
}
