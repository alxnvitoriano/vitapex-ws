import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import gsap from 'gsap'
import { createVitapexConstellationModel, graph, MARK_SIZE, smoother } from './constellation'

export interface StageStats { nodes: number; links: number; totalNodes: number; totalLinks: number; cursor: { x: number; y: number } | null }

export function createStage(canvas: HTMLCanvasElement, opts: { coarse: boolean }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  const scene = new THREE.Scene()
  // scene.background is colour-managed; a raw clear colour got sRGB-encoded twice by OutputPass.
  scene.background = new THREE.Color('#05030a')
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200)
  const model = createVitapexConstellationModel(graph, { dustCount: opts.coarse ? 200 : 380 })
  scene.add(model.group)

  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.9, 0.5, 0.04)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  let baseZ = 15
  let halfH = 4
  let pulsed = false
  let exit = 0 // 0..1 while the hero scrolls out after the pin releases
  let heroAssemble = 0 // driven by the hero's scrubbed timeline
  let reprise = 0 // 0..1 while the footer scrolls in: the constellation comes back
  let footerScroll = 0 // viewports scrolled after the reprise settles: the mark travels with the footer
  let halfW = 4
  const pointer = { ndc: new THREE.Vector2(), smooth: new THREE.Vector2(), active: false }
  const raycaster = new THREE.Raycaster()
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
  const hit = new THREE.Vector3()
  const cursorLocal = new THREE.Vector3()
  const listeners: ((s: StageStats) => void)[] = []

  function resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio, 1.75)
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    composer.setPixelRatio(dpr)
    composer.setSize(w, h)
    bloom.resolution.set(w / 2, h / 2)
    camera.aspect = w / h
    camera.updateProjectionMatrix()

    // Frame the assembled mark: a share of the viewport width, never too tall.
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const a = camera.aspect
    const widthShare = a < 0.8 ? 0.9 : a < 1.3 ? 0.72 : 0.5
    baseZ = Math.max(MARK_SIZE.width / (widthShare * 2 * tanHalf * a), MARK_SIZE.height / (0.38 * 2 * tanHalf))
    halfH = baseZ * tanHalf
    halfW = halfH * a
    model.setBounds(halfH * a, halfH)
    model.setPixelScale((h * dpr) / (2 * tanHalf))
  }

  function onPointer(e: PointerEvent) {
    pointer.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
    pointer.active = e.pointerType === 'mouse' || e.pointerType === 'pen'
  }
  window.addEventListener('pointermove', onPointer, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => { pointer.active = false })
  window.addEventListener('resize', resize)
  resize()

  function pulse() {
    const mat = model.ring.material as THREE.MeshBasicMaterial
    gsap.timeline()
      .set(model.ring.scale, { x: 0.05, y: 0.05, z: 0.05 })
      .set(mat, { opacity: 0.9 })
      .to(model.ring.scale, { x: 7, y: 7, z: 7, duration: 1.8, ease: 'expo.out' }, 0)
      .to(mat, { opacity: 0, duration: 1.8, ease: 'power2.out' }, 0)
      .fromTo([model.uniforms.nodePulse, model.uniforms.edgePulse], { value: 1.6 }, { value: 0, duration: 1.4, ease: 'power3.out' }, 0)
  }

  function render(time: number) {
    // one assemble source at a time: the footer reprise re-runs the last 55% of the build
    const r = smoother(reprise)
    model.setAssemble(reprise > 0.001 ? 0.45 + 0.55 * r : heroAssemble)
    const a = model.getAssemble()
    const settled = smoother(a)
    pointer.smooth.lerp(pointer.ndc, 0.05)
    // scrolling down = camera sinking, so the z=0 mark moves up exactly with the page while deeper
    // dust drifts slower (free parallax). One viewport of scroll = 2*halfH world units at z=0.
    // The exit starts 1:1 with the page and ends 1.6 viewports up, so the apex ring's glow
    // never bleeds over the top edge while the sections below are on screen.
    const away = exit + 0.6 * exit * exit
    const sink = (away * (1 - r) + footerScroll) * 2 * halfH
    camera.position.set(pointer.smooth.x * baseZ * 0.03, pointer.smooth.y * baseZ * 0.02 - sink, baseZ * (1.08 - 0.08 * settled))
    camera.lookAt(0, -sink, 0)
    // the assembled mark rises to the upper third, leaving room for the wordmark
    // hero: mark rises to the upper third. footer: it settles smaller and dimmer, upper right
    // on wide screens (beside the headline), centred above it on narrow ones
    const wide = halfW / halfH > 1.1
    const footer = wide ? { x: halfW * 0.44, y: halfH * 0.36, s: 0.66, i: 0.85 } : { x: 0, y: halfH * 0.5, s: 0.92, i: 0.9 }
    model.mark.position.set(footer.x * r, halfH * 0.32 * settled * (1 - r) + footer.y * r, 0)
    model.mark.scale.setScalar(1 + (footer.s - 1) * r)
    model.setIntensity(1 + (footer.i - 1) * r)
    model.group.updateMatrixWorld()

    let cursor: THREE.Vector3 | null = null
    if (pointer.active) {
      raycaster.setFromCamera(pointer.ndc, camera)
      if (raycaster.ray.intersectPlane(plane, hit)) {
        cursorLocal.copy(hit)
        model.mark.worldToLocal(cursorLocal)
        cursor = cursorLocal
      }
    }
    model.update(time, cursor)
    composer.render()

    const s = model.stats
    if (!pulsed && s.links === s.totalLinks) { pulsed = true; pulse() }
    if (pulsed && s.links < s.totalLinks * 0.7) pulsed = false
    const out: StageStats = { ...s, cursor: cursor ? { x: cursor.x, y: cursor.y } : null }
    for (const l of listeners) l(out)
  }

  return {
    model,
    bloom,
    render,
    resize,
    onStats: (fn: (s: StageStats) => void) => listeners.push(fn),
    setExit: (e: number) => { exit = e },
    setHeroAssemble: (a: number) => { heroAssemble = a },
    setReprise: (v: number) => { reprise = v },
    setFooterScroll: (v: number) => { footerScroll = v },
  }
}

export type Stage = ReturnType<typeof createStage>
