import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { Observer } from 'gsap/Observer'
import { headReveal } from './portfolio'
import { travel } from './ui'

gsap.registerPlugin(Observer)

const NS = 'http://www.w3.org/2000/svg'
type Pt = [number, number]

/** Down the left arm of the V, up the right arm, then inward to the apex inside it. */
const STARS: { p: Pt; label: string; anchor: 'start' | 'middle' | 'end'; dx: number; dy: number }[] = [
  { p: [40, 60], label: 'Conversa', anchor: 'start', dx: -6, dy: -26 },
  { p: [170, 270], label: 'Proposta', anchor: 'end', dx: -22, dy: 5 },
  { p: [300, 480], label: 'Design', anchor: 'middle', dx: 0, dy: 40 },
  { p: [430, 270], label: 'Desenvolvimento', anchor: 'start', dx: 22, dy: 5 },
  { p: [560, 60], label: 'Lançamento', anchor: 'end', dx: 6, dy: -26 },
  { p: [300, 200], label: 'Evolução', anchor: 'middle', dx: 0, dy: -32 },
]
/** Edges that close the mark once the route reaches the apex. */
const COMPLETE: [number, number][] = [[0, 5], [2, 5]]
const LAST = STARS.length - 1

const SPARK = 'M0-9 1.6-1.6 9 0 1.6 1.6 0 9-1.6 1.6-9 0-1.6-1.6Z'

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent?: Element) {
  const node = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
  parent?.append(node)
  return node
}

const pathOf = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ')

/** Builds the constellation map and returns a function that renders any point of the journey (t in 0..6). */
function buildMap(svg: SVGSVGElement) {
  const defs = el('defs', {}, svg)
  const grad = el('linearGradient', { id: 'pm-grad', gradientUnits: 'userSpaceOnUse', x1: 40, y1: 60, x2: 560, y2: 60 }, defs)
  el('stop', { offset: 0, 'stop-color': '#7c3aed' }, grad)
  el('stop', { offset: 0.5, 'stop-color': '#c084fc' }, grad)
  el('stop', { offset: 1, 'stop-color': '#f3e8ff' }, grad)
  const halo = el('radialGradient', { id: 'pm-halo' }, defs)
  el('stop', { offset: 0, 'stop-color': 'rgba(192, 132, 252, 0.6)' }, halo)
  el('stop', { offset: 1, 'stop-color': 'rgba(124, 58, 237, 0)' }, halo)

  // background dust, seeded so it never reshuffles
  const rnd = mulberry32(20261205)
  const dust = el('g', { class: 'pm-dust' }, svg)
  for (let i = 0; i < 70; i++) {
    const c = el('circle', { cx: (-30 + rnd() * 660).toFixed(1), cy: (rnd() * 520).toFixed(1), r: (0.5 + rnd() * 1.1).toFixed(2) }, dust)
    c.setAttribute('style', `--o:${(0.15 + rnd() * 0.45).toFixed(2)};--d:${(2 + rnd() * 3).toFixed(1)}s;animation-delay:-${(rnd() * 5).toFixed(1)}s`)
  }

  const pts = STARS.map((s) => s.p)
  el('path', { class: 'pm-guide', d: pathOf(pts) + COMPLETE.map(([a, b]) => ` ${pathOf([pts[a], pts[b]])}`).join('') }, svg)

  const completes = COMPLETE.map(([a, b]) => {
    const len = Math.hypot(pts[b][0] - pts[a][0], pts[b][1] - pts[a][1])
    const p = el('path', { d: pathOf([pts[a], pts[b]]), 'stroke-dasharray': len, 'stroke-dashoffset': len }, el('g', { class: 'pm-complete' }, svg))
    return { p, len }
  })

  const seg = pts.slice(0, -1).map((p, i) => Math.hypot(pts[i + 1][0] - p[0], pts[i + 1][1] - p[1]))
  const cum = seg.reduce<number[]>((acc, l) => [...acc, acc[acc.length - 1] + l], [0])
  const total = cum[cum.length - 1]
  const route = el('path', { class: 'pm-route', d: pathOf(pts), 'stroke-dasharray': total, 'stroke-dashoffset': total }, svg)

  const stars = STARS.map((s, i) => {
    const g = el('g', { class: 'pm-star', transform: `translate(${s.p[0]} ${s.p[1]})` }, svg)
    el('circle', { class: 'halo', r: i === LAST ? 34 : 24 }, g)
    el('circle', { class: 'core', r: 4.5 }, g)
    el('path', { class: 'spark', d: SPARK, transform: i === LAST ? 'scale(1.5)' : '' }, g)
    const text = el('text', { class: 'pm-label', x: s.dx, y: s.dy, 'text-anchor': s.anchor }, g)
    const n = el('tspan', {}, text)
    n.textContent = `0${i + 1} `
    text.append(document.createTextNode(s.label))
    return g
  })

  const ring = el('circle', { class: 'pm-ring', cx: pts[LAST][0], cy: pts[LAST][1], r: 30 }, svg)
  const comet = el('circle', { class: 'pm-comet', r: 4, cx: pts[0][0], cy: pts[0][1] }, svg)

  const ease = gsap.parseEase('power2.inOut')
  const pointAt = (d: number): Pt => {
    const k = Math.max(0, Math.min(seg.length - 1, cum.findIndex((c, i) => d <= cum[i + 1]) ))
    const f = seg[k] ? (d - cum[k]) / seg[k] : 0
    return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]
  }

  let apexLit = false
  /** t: 0..5 travels star to star (lingering near each one), 5..6 closes the mark. Returns the current star. */
  const render = (t: number) => {
    const k = Math.min(seg.length - 1, Math.floor(Math.min(t, LAST)))
    const drawn = t >= LAST ? total : cum[k] + seg[k] * ease(t - k)
    route.setAttribute('stroke-dashoffset', String(total - drawn))
    const [x, y] = pointAt(drawn)
    comet.setAttribute('cx', x.toFixed(2))
    comet.setAttribute('cy', y.toFixed(2))
    comet.style.opacity = String(t < LAST ? 1 : Math.max(0, 1 - (t - LAST) * 6))

    let current = 0
    stars.forEach((g, i) => {
      const on = cum[i] <= drawn + 0.5
      if (on) current = i
      g.classList.toggle('is-on', on)
    })
    stars.forEach((g, i) => g.classList.toggle('is-current', i === current))

    const c = ease(Math.max(0, Math.min(1, t - LAST)))
    completes.forEach(({ p, len }) => p.setAttribute('stroke-dashoffset', String(len * (1 - c))))
    const lit = c > 0.98
    if (lit && !apexLit) gsap.fromTo(ring, { scale: 0.4, opacity: 0.9 }, { scale: 3, opacity: 0, duration: 1.6, ease: 'expo.out' })
    apexLit = lit
    return current
  }
  return { render, stars }
}

function promises(root: HTMLElement) {
  const list = root.querySelector('.promises')
  const items = root.querySelectorAll('.promise')
  if (!list) return
  const tl = gsap.timeline({ scrollTrigger: { trigger: list, start: 'top 80%', toggleActions: 'play none none reverse' } })
  tl.fromTo(items, { '--s': 0 }, { '--s': 1, duration: 1.4, stagger: 0.12, ease: 'expo.inOut' })
    .from(root.querySelectorAll('.promise > *'), { autoAlpha: 0, y: 24, duration: 1, stagger: 0.04, ease: 'expo.out' }, 0.2)
  gsap.from(root.querySelectorAll('.proc-cta > *'), {
    autoAlpha: 0, y: 40, duration: 1.2, stagger: 0.1, ease: 'expo.out',
    scrollTrigger: { trigger: root.querySelector('.proc-cta'), start: 'top 85%', toggleActions: 'play none none reverse' },
  })
}

export function initProcess(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('.proc')
  if (!root) return
  const svg = root.querySelector<SVGSVGElement>('.proc-map')!
  const { render, stars } = buildMap(svg)
  const steps = gsap.utils.toArray<HTMLElement>(root.querySelectorAll('.step'))
  const count = root.querySelector('.proc-count')
  const bar = root.querySelector('.proc-bar i')

  if (reduced) {
    root.classList.add('is-static')
    render(LAST + 1)
    return
  }

  headReveal(root)
  promises(root)
  const mm = gsap.matchMedia()

  mm.add('(min-width: 961px)', () => {
    let shown = -1
    const show = (i: number) => {
      if (i === shown) return
      const dir = i > shown ? 1 : -1
      const prev = steps[shown]
      const cur = steps[i]
      // anything that is neither leaving nor arriving vanishes now, so no entrance can resurface a passed step
      steps.forEach((s) => {
        gsap.killTweensOf(s)
        if (s !== prev && s !== cur) gsap.set(s, { autoAlpha: 0 })
      })
      if (prev) gsap.to(prev, { autoAlpha: 0, y: -30 * dir, duration: 0.25, ease: 'power2.in' })
      const parts = cur.querySelectorAll('.step-title, .step-text, .step-get')
      gsap.killTweensOf(parts)
      gsap.fromTo(cur, { autoAlpha: 0, y: 36 * dir }, { autoAlpha: 1, y: 0, duration: 0.7, delay: prev ? 0.08 : 0, ease: 'expo.out' })
      gsap.fromTo(parts, { y: 22 * dir }, { y: 0, duration: 0.9, stagger: 0.05, delay: prev ? 0.08 : 0, ease: 'expo.out' })
      if (count) count.textContent = `0${i + 1}`
      shown = i
    }
    gsap.set(steps, { autoAlpha: 0 })
    show(render(0))

    const smoother = ScrollSmoother.get()
    const setY = (y: number) => { if (smoother) smoother.scrollTop(y); else window.scrollTo(0, y) }

    // The route is driven by the current step, never by the (smoothed, lagging) scroll position:
    // the text switches the moment a step is chosen and the line draws straight to its star.
    const journey = { t: 0 }
    let step = 0
    let lockUntil = 0
    let steppedAt = 0
    const locked = () => performance.now() < lockUntil

    // one wheel/touch gesture = one step, so a fast scroll can't skip what each step says
    const obs = Observer.create({
      target: window, type: 'wheel,touch', wheelSpeed: -1, tolerance: 10, preventDefault: true,
      onUp: () => move(1),
      onDown: () => move(-1),
    })
    obs.disable()

    let st: ScrollTrigger | undefined
    st = ScrollTrigger.create({
      trigger: root.querySelector('.proc-pin'), start: 'top top', end: () => `+=${window.innerHeight * 3}`, pin: true,
      // entering, even mid-fling, always lands on the first (or, from below, the last) step
      onEnter: () => enter(0),
      onEnterBack: () => enter(LAST),
      onLeave: () => obs.disable(),
      onLeaveBack: () => obs.disable(),
      // keyboard and scrollbar still scroll freely: map the position to the nearest step
      onUpdate: (self) => {
        if (locked() || !self.isActive || travel.active) return
        const n = Math.round(self.progress * LAST)
        if (n !== step) goTo(n, false)
      },
    })
    function stepY(t: ScrollTrigger, i: number) {
      return t.start + ((t.end - t.start) * i) / LAST + (i === 0 ? 2 : i === LAST ? -2 : 0)
    }

    function goTo(n: number, scroll = true) {
      const to = n === LAST ? LAST + 1 : n
      const span = Math.abs(to - journey.t)
      const duration = Math.min(1.6, 0.35 + 0.4 * span)
      step = n
      steppedAt = performance.now()
      show(n)
      gsap.to(bar, { scaleX: n / LAST, duration: 0.6, ease: 'power3.out', overwrite: true })
      // per-segment easing lives in render(), so a linear t still slows down at every star
      gsap.to(journey, { t: to, duration, ease: 'none', overwrite: true, onUpdate: () => { render(journey.t) } })
      lockUntil = performance.now() + Math.max(900, (duration + 0.45) * 1000)
      if (scroll && st) setY(stepY(st, n))
    }

    // `key`: keyboard presses carry no momentum, so they only need a short debounce, not the wheel lock
    function move(dir: number, key = false) {
      if (key ? performance.now() - steppedAt < 280 : locked()) return
      const n = step + dir
      if (n < 0 || n > LAST) {
        // past either end: hand the scroll back to the page, gliding half a screen so the same gesture carries on
        obs.disable()
        if (!st) return
        const y = n < 0 ? st.start - window.innerHeight * 0.5 : st.end + window.innerHeight * 0.5
        lockUntil = performance.now() + 900
        if (smoother) smoother.scrollTo(y, true)
        else window.scrollTo({ top: y, behavior: 'smooth' })
        return
      }
      goTo(n)
    }

    function enter(i: number) {
      // a jump straight over the section (menu link, back to top) enters and leaves in one go: don't capture it
      requestAnimationFrame(() => {
        if (!st?.isActive || travel.active) return
        obs.enable()
        goTo(i)
        // swallow the tail of the gesture that brought the visitor in (trackpad momentum lasts ~1s)
        lockUntil = Math.max(lockUntil, performance.now() + 1300)
      })
    }

    // keyboard paging inside the section also moves exactly one step
    const KEYS: Record<string, number> = { PageDown: 1, ArrowDown: 1, ' ': 1, PageUp: -1, ArrowUp: -1 }
    const onKey = (e: KeyboardEvent) => {
      const dir = KEYS[e.key]
      if (!dir || !obs.isEnabled || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      e.preventDefault()
      if (e.repeat) return
      move(e.key === ' ' && e.shiftKey ? -1 : dir, true)
    }
    window.addEventListener('keydown', onKey)

    const clicks = stars.map((g, i) => {
      const onClick = () => { if (st?.isActive) goTo(i) }
      g.setAttribute('data-cursor', '')
      g.addEventListener('click', onClick)
      return () => g.removeEventListener('click', onClick)
    })

    return () => {
      obs.kill()
      st?.kill()
      window.removeEventListener('keydown', onKey)
      clicks.forEach((off) => off())
      gsap.set(steps, { clearProps: 'all' })
    }
  })

  mm.add('(max-width: 960px)', () => {
    root.classList.add('is-static')
    const journey = { t: 0 }
    render(0)
    gsap.to(journey, {
      t: LAST + 1, duration: 4.2, ease: 'power1.inOut', onUpdate: () => { render(journey.t) },
      scrollTrigger: { trigger: svg, start: 'top 75%', toggleActions: 'play none none none' },
    })
    steps.forEach((s) => gsap.from(s, {
      autoAlpha: 0, y: 30, duration: 1, ease: 'expo.out',
      scrollTrigger: { trigger: s, start: 'top 85%', toggleActions: 'play none none reverse' },
    }))
    return () => root.classList.remove('is-static')
  })
}
