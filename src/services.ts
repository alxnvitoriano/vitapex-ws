import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { headReveal } from './portfolio'

gsap.registerPlugin(MotionPathPlugin)

const nf = new Intl.NumberFormat('pt-BR')
const pad2 = (n: number) => String(n).padStart(2, '0')

/** Where `el` sits inside `box`, as CSS percentages (transform-safe: both rects move together). */
function at(box: HTMLElement, el: Element, ax = 0.5, ay = 0.5) {
  const b = box.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  return {
    left: `${((r.left - b.left + r.width * ax) / b.width) * 100}%`,
    top: `${((r.top - b.top + r.height * ay) / b.height) * 100}%`,
  }
}

type Demo = gsap.core.Timeline

/* ---- 01 site: the page assembles, the cursor clicks the CTA, then the frame narrows to phone width ---- */
function siteDemo(box: HTMLElement): Demo {
  const q = gsap.utils.selector(box)
  const frame = box.querySelector<HTMLElement>('.ds-frame')!
  const label = box.querySelector<HTMLElement>('.ds-width')!
  const cursor = box.querySelector('.demo-cursor')!
  const cta = box.querySelector('.ds-btn')!
  const w = { v: 1 }
  const apply = () => {
    frame.style.width = `${40 + 60 * w.v}%`
    frame.style.borderRadius = `${28 - 14 * w.v}px`
    label.textContent = `${Math.round(390 + 1050 * w.v)}px`
  }

  return gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.5, defaults: { ease: 'expo.out' } })
    .call(() => { w.v = 1; apply() })
    .fromTo(q('.ds-page > *'), { autoAlpha: 1 }, { autoAlpha: 1, duration: 0.01 })
    .fromTo(q('.ds-nav > *'), { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, stagger: 0.05, duration: 0.6 })
    .fromTo(q('.ds-kicker'), { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: 0.6 }, '-=0.3')
    .fromTo(q('.ds-h'), { autoAlpha: 0, yPercent: 60 }, { autoAlpha: 1, yPercent: 0, stagger: 0.1, duration: 0.8 }, '<0.1')
    .fromTo(q('.ds-p'), { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, stagger: 0.08, duration: 0.7 }, '<0.2')
    .fromTo(q('.ds-btn'), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, stagger: 0.08, duration: 0.6, ease: 'back.out(2)' }, '<0.2')
    .fromTo(q('.ds-img'), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut' }, '<-0.3')
    .fromTo(q('.ds-card'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.7 }, '<0.4')
    .addLabel('still')
    .fromTo(cursor, { autoAlpha: 0, left: '80%', top: '92%' }, {
      autoAlpha: 1, left: () => at(box, cta, 0.6, 0.6).left, top: () => at(box, cta, 0.6, 0.6).top, duration: 1, ease: 'power3.inOut',
    }, '+=0.2')
    .to(cta, { scale: 0.9, duration: 0.1, yoyo: true, repeat: 1, ease: 'power1.inOut' })
    .to(cursor, { autoAlpha: 0, duration: 0.3, ease: 'power2.out' }, '+=0.2')
    .to(w, { v: 0, duration: 1.4, ease: 'expo.inOut', onUpdate: apply }, '+=0.1')
    .to(w, { v: 1, duration: 1.2, ease: 'expo.inOut', onUpdate: apply }, '+=1.6')
    .to(q('.ds-page > *'), { autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, '+=1.4')
}

/* ---- 02 shop: add to cart, the product flies into the cart, order confirmed ---- */
function shopDemo(box: HTMLElement): Demo {
  const q = gsap.utils.selector(box)
  const prods = q('.dsh-prod')
  const btn = q('.dsh-prod u')[1]
  const img = q('.dsh-img')[1]
  const cart = box.querySelector('.dsh-cart')!
  const badge = box.querySelector<HTMLElement>('.dsh-badge')!
  const fly = box.querySelector('.dsh-fly')!
  const toast = box.querySelector('.dsh-toast')!
  const order = box.querySelector<HTMLElement>('.dsh-order')!
  const cursor = box.querySelector('.demo-cursor')!
  let n = 1043

  return gsap.timeline({
    paused: true, repeat: -1, repeatDelay: 0.4, defaults: { ease: 'expo.out' },
    onRepeat: () => { order.textContent = `#${++n}` },
  })
    .call(() => { badge.textContent = '2' })
    .fromTo(prods, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.8 })
    .fromTo(btn, { backgroundColor: '#14101f' }, { backgroundColor: '#14101f', duration: 0.01 }, '<')
    .addLabel('still')
    .fromTo(cursor, { autoAlpha: 0, left: '22%', top: '94%' }, {
      autoAlpha: 1, left: () => at(box, btn, 0.55, 0.6).left, top: () => at(box, btn, 0.55, 0.6).top, duration: 1.1, ease: 'power3.inOut',
    }, '+=0.2')
    .to(btn, { scale: 0.9, duration: 0.1, yoyo: true, repeat: 1, ease: 'power1.inOut' })
    .to(btn, { backgroundColor: '#7c3aed', duration: 0.3 }, '<')
    .fromTo(fly, {
      autoAlpha: 1, scale: 1, transformOrigin: '50% 50%',
      left: () => at(box, img, 0, 0).left, top: () => at(box, img, 0, 0).top,
      width: () => `${(img.getBoundingClientRect().width / box.getBoundingClientRect().width) * 100}%`,
    }, {
      left: () => at(box, cart, 0, 0).left, top: () => at(box, cart, 0, 0).top, scale: 0.2, autoAlpha: 0.3, duration: 0.9, ease: 'power3.in',
    }, '<0.1')
    .set(fly, { autoAlpha: 0 })
    .call(() => { badge.textContent = '3' })
    .fromTo(badge, { scale: 1.9 }, { scale: 1, duration: 0.7, ease: 'back.out(3)' })
    .to(cursor, { autoAlpha: 0, duration: 0.3 }, '<')
    .fromTo(toast, { autoAlpha: 0, y: 24, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.8 }, '+=0.2')
    .to(toast, { autoAlpha: 0, y: -12, duration: 0.5, ease: 'power2.in' }, '+=2.2')
    .to(prods, { autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, '<')
}

/* ---- 03 dashboard: counters tick, bars grow, the trend line draws, rows arrive ---- */
function dashDemo(box: HTMLElement): Demo {
  const q = gsap.utils.selector(box)
  const blocks = q('.dd-kpis, .dd-charts, .dd-table')
  const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.5, defaults: { ease: 'expo.out' } })
    .fromTo(blocks, { autoAlpha: 1 }, { autoAlpha: 1, duration: 0.01 })
    .fromTo(q('.dd-kpi'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.7 })

  q('.dd-kpi b').forEach((b, i) => {
    const el = b as HTMLElement
    const to = Number(el.dataset.to)
    const pre = el.dataset.prefix || ''
    const o = { v: 0 }
    tl.fromTo(o, { v: 0 }, {
      v: to, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = pre + nf.format(Math.round(o.v)) },
    }, i === 0 ? '<0.1' : '<')
  })

  return tl
    .fromTo(q('.dd-bars i'), { scaleY: 0 }, { scaleY: 1, stagger: 0.05, duration: 0.9 }, '<0.2')
    .fromTo(q('.dd-line'), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'power2.inOut' }, '<0.1')
    .fromTo(q('.dd-row'), { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, stagger: 0.1, duration: 0.6 }, '<0.4')
    .addLabel('still')
    .to(blocks, { autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, '+=3.6')
}

/* ---- 04 app: push notification, the rider follows the route, steps light up ---- */
function appDemo(box: HTMLElement): Demo {
  const q = gsap.utils.selector(box)
  const steps = q('.da-steps li')
  const route = box.querySelector<SVGPathElement>('.da-route')!
  const rider = box.querySelector('.da-rider')!
  const min = box.querySelector<HTMLElement>('.da-min')!
  const push = box.querySelector('.da-push')!
  const len = route.getTotalLength()
  const mp = { path: route, align: route, alignOrigin: [0.5, 0.5] as [number, number] }
  const setStep = (k: number) => steps.forEach((li, i) => {
    li.classList.toggle('done', i < k)
    li.classList.toggle('now', i === k - 1 && k < steps.length)
  })
  const ride = (p: number) => {
    route.style.strokeDasharray = `${len}`
    route.style.strokeDashoffset = `${len * (1 - p)}`
    min.textContent = String(Math.round(18 - 16 * p))
  }

  return gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.6, defaults: { ease: 'expo.out' } })
    .call(() => { setStep(1); ride(0) })
    .set(rider, { motionPath: { ...mp, end: 0 } })
    .call(() => setStep(2), undefined, '+=0.9')
    .fromTo(push, { autoAlpha: 0, y: -30, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.8 }, '+=0.7')
    .call(() => setStep(3), undefined, '<')
    .addLabel('still')
    .to(rider, {
      motionPath: mp, duration: 3.4, ease: 'power1.inOut',
      onUpdate() { ride(this.progress()) },
    }, '+=0.3')
    .to(push, { autoAlpha: 0, y: -16, duration: 0.5, ease: 'power2.in' }, '-=2')
    .call(() => setStep(4))
    .to({}, { duration: 1.8 })
}

/* ---- 05 automation: pulses travel the wires, each node lights up, the log fills ---- */
function flowDemo(box: HTMLElement): Demo {
  const q = gsap.utils.selector(box)
  const nodes = q('.df-node')
  const pulses = q('.df-pulse')
  const lines = q('.df-log p')
  const wire = (id: string) => box.querySelector<SVGPathElement>(`#${id}`)!
  const num = box.querySelector<HTMLElement>('.df-n')!
  const light = (on: number[]) => nodes.forEach((nd, i) => nd.classList.toggle('is-lit', on.includes(i)))
  const travel = (pulse: Element, path: SVGPathElement) => ({ motionPath: { path, align: path, alignOrigin: [0.5, 0.5] as [number, number] }, duration: 0.8, ease: 'power1.inOut' })
  let n = 1043

  return gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.6, onRepeat: () => { num.textContent = `#${++n}` } })
    .call(() => light([]))
    .set(lines, { autoAlpha: 0 })
    .set(pulses, { autoAlpha: 0 })
    .call(() => light([0]), undefined, 0.3)
    .to(lines[0], { autoAlpha: 1, duration: 0.3 }, '<')
    .set(pulses[0], { autoAlpha: 1 }, '+=0.3')
    .to(pulses[0], travel(pulses[0], wire('df-w1')))
    .set(pulses[0], { autoAlpha: 0 })
    .call(() => light([0, 1]))
    .to(lines[1], { autoAlpha: 1, duration: 0.3 }, '<')
    .set(pulses.slice(1), { autoAlpha: 1 }, '+=0.35')
    .to(pulses[1], travel(pulses[1], wire('df-w2')))
    .to(pulses[2], travel(pulses[2], wire('df-w3')), '<')
    .to(pulses[3], travel(pulses[3], wire('df-w4')), '<')
    .set(pulses, { autoAlpha: 0 })
    .call(() => light([0, 1, 2, 3, 4]))
    .to(lines.slice(2), { autoAlpha: 1, duration: 0.3, stagger: 0.25 }, '<')
    .addLabel('still')
    .call(() => light([]), undefined, '+=2')
    .to(lines, { autoAlpha: 0, duration: 0.4 }, '<')
}

const FACTORIES: Record<string, (box: HTMLElement) => Demo> = { site: siteDemo, shop: shopDemo, dash: dashDemo, app: appDemo, flow: flowDemo }

function buildDemos(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>('.svc')).map((panel) => {
    const box = panel.querySelector<HTMLElement>('[data-demo]')
    return box ? FACTORIES[box.dataset.demo!]?.(box) : undefined
  })
}

/** Desktop: the track slides sideways while pinned; only the demo in front plays. Mobile: plain stack. */
function track(root: HTMLElement, demos: (Demo | undefined)[]) {
  const pin = root.querySelector<HTMLElement>('.svc-pin')!
  const rail = root.querySelector<HTMLElement>('.svc-track')!
  const panels = gsap.utils.toArray<HTMLElement>(root.querySelectorAll('.svc'))
  const dots = Array.from(root.querySelectorAll('.svc-dots i'))
  const fill = root.querySelector('.svc-dots-fill')
  const count = root.querySelector('.svc-count b')
  const mm = gsap.matchMedia()

  mm.add('(min-width: 961px)', () => {
    let current = 0
    let visible = false
    const activate = (i: number) => {
      if (i === current) return
      demos[current]?.pause()
      current = i
      if (visible) demos[i]?.restart()
      dots.forEach((d, k) => d.classList.toggle('on', k <= i))
      if (count) count.textContent = pad2(i + 1)
    }
    dots[0]?.classList.add('on')

    const distance = () => rail.scrollWidth - window.innerWidth
    const slide = gsap.to(rail, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: pin, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true,
        onUpdate: (self) => {
          gsap.set(fill, { scaleX: self.progress })
          activate(Math.round(self.progress * (panels.length - 1)))
        },
      },
    })

    // demos only run while the track is on screen (the end is measured on what follows the pin,
    // because the pinned element's own bottom doesn't include the pin's scroll distance)
    ScrollTrigger.create({
      trigger: pin, start: 'top 60%', endTrigger: root.querySelector('.svc-more') ?? pin, end: 'top 30%',
      onToggle: (self) => {
        visible = self.isActive
        if (visible) demos[current]?.restart()
        else demos[current]?.pause()
      },
    })

    panels.forEach((p, i) => {
      const parts = p.querySelectorAll('.svc-info > *')
      const scrollTrigger = i === 0
        ? { trigger: pin, start: 'top 60%', toggleActions: 'play none none reverse' }
        : { trigger: p, containerAnimation: slide, start: 'left 70%', toggleActions: 'play none none reverse' }
      gsap.from(parts, { autoAlpha: 0, y: 34, stagger: 0.05, duration: 1, ease: 'expo.out', scrollTrigger })
    })

    return () => demos.forEach((d) => d?.pause())
  })

  mm.add('(max-width: 960px)', () => {
    panels.forEach((p, i) => {
      ScrollTrigger.create({
        trigger: p.querySelector('.svc-stage'), start: 'top 85%', end: 'bottom 10%',
        onToggle: (self) => { if (self.isActive) demos[i]?.restart(); else demos[i]?.pause() },
      })
      gsap.from(p.querySelectorAll('.svc-info > *'), {
        autoAlpha: 0, y: 30, stagger: 0.05, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: p, start: 'top 80%', toggleActions: 'play none none reverse' },
      })
    })
    return () => demos.forEach((d) => d?.pause())
  })
}

function duo(root: HTMLElement) {
  const cards = root.querySelectorAll('.duo')
  gsap.from(cards, {
    autoAlpha: 0, y: 50, stagger: 0.12, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: root.querySelector('.svc-duo'), start: 'top 80%', toggleActions: 'play none none reverse' },
  })
  // the consulting graph draws itself, star by star
  const graph = root.querySelector<SVGPathElement>('.duo-graph path')
  if (graph) {
    const len = graph.getTotalLength()
    gsap.timeline({ scrollTrigger: { trigger: graph, start: 'top 85%', toggleActions: 'play none none reverse' } })
      .fromTo(graph, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' })
      .from(root.querySelectorAll('.duo-graph circle'), { scale: 0, transformOrigin: '50% 50%', stagger: 0.08, duration: 0.6, ease: 'back.out(3)' }, 0.3)
  }
}

/** Two marquees in opposite directions; a fast scroll throws them forward, then they settle. */
function marquees(root: HTMLElement) {
  const segs = root.querySelector<HTMLElement>('.segs')
  if (!segs) return
  const loops = Array.from(segs.querySelectorAll<HTMLElement>('.seg-row')).map((row) => {
    const rail = row.querySelector<HTMLElement>('.seg-track')!
    Array.from(rail.children).forEach((c) => {
      const clone = c.cloneNode(true) as HTMLElement
      clone.setAttribute('aria-hidden', 'true')
      rail.append(clone)
    })
    const left = Number(row.dataset.dir) < 0
    return gsap.fromTo(rail, { xPercent: left ? 0 : -50 }, { xPercent: left ? -50 : 0, duration: 46, ease: 'none', repeat: -1, paused: true })
  })

  let boost = 0
  ScrollTrigger.create({
    trigger: segs, start: 'top bottom', end: 'bottom top',
    onToggle: (self) => loops.forEach((t) => (self.isActive ? t.play() : t.pause())),
    onUpdate: (self) => { boost = Math.max(boost, Math.min(Math.abs(self.getVelocity()) / 220, 9)) },
  })
  gsap.ticker.add(() => {
    if (boost < 0.001) return
    boost *= 0.93
    loops.forEach((t) => t.timeScale(1 + boost))
  })

  gsap.from(segs.querySelectorAll('.seg-row'), {
    autoAlpha: 0, y: 60, stagger: 0.1, duration: 1.3, ease: 'expo.out',
    scrollTrigger: { trigger: segs, start: 'top 80%', toggleActions: 'play none none reverse' },
  })
}

export function initServices(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('.svcs')
  if (!root) return
  const demos = buildDemos(root)
  if (import.meta.env.DEV) Object.assign(window, { __svcDemos: demos })

  // every demo rests on its composed frame until it comes to the front (never a blank screen)
  demos.forEach((d) => d?.seek('still', false))

  if (reduced) {
    // no pin, no loops
    root.classList.add('is-static')
    return
  }

  headReveal(root)
  track(root, demos)
  duo(root)
  marquees(root)
}
