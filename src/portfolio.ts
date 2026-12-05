import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const nf = new Intl.NumberFormat('pt-BR')

export function headReveal(root: HTMLElement) {
  const lines = root.querySelectorAll('.work-title .line-inner')
  const reveals = root.querySelectorAll('.work-head [data-reveal]')
  gsap.set(lines, { yPercent: 108 })
  gsap.set(reveals, { autoAlpha: 0, y: 28 })
  gsap.timeline({ scrollTrigger: { trigger: root.querySelector('.work-head'), start: 'top 70%', toggleActions: 'play none none reverse' } })
    .to(reveals[0], { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 0)
    .to(lines, { yPercent: 0, duration: 1.4, stagger: 0.1, ease: 'expo.out' }, 0.05)
    .to(reveals[1], { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out' }, 0.4)
}

/** Featured cases stack: each new case slides over the previous one, which recedes into the dark. */
function caseStack(root: HTMLElement) {
  const cases = gsap.utils.toArray<HTMLElement>(root.querySelectorAll('.case'))
  const mm = gsap.matchMedia()

  // pin a wrapper and scale the case inside it: the pin owns the wrapper's transform
  const wraps = cases.map((c) => {
    const w = document.createElement('div')
    w.className = 'case-wrap'
    c.before(w)
    w.append(c)
    return w
  })

  mm.add('(min-width: 961px)', () => {
    const last = wraps[wraps.length - 1]
    cases.forEach((c, i) => {
      if (i === cases.length - 1) return
      ScrollTrigger.create({ trigger: wraps[i], start: 'top top', endTrigger: last, end: 'top top', pin: true, pinSpacing: false })
      // explicit start values: GSAP can't interpolate from `filter: none` (it jumps to brightness 0)
      gsap.fromTo(c, { scale: 1, filter: 'brightness(1)', borderRadius: 28 }, {
        scale: 0.9, filter: 'brightness(0.35)', borderRadius: 40, ease: 'none', immediateRender: false,
        scrollTrigger: { trigger: wraps[i + 1], start: 'top bottom', end: 'top top', scrub: true },
      })
    })
  })

  cases.forEach((c) => {
    // devices drift at different speeds while the case travels through the viewport
    c.querySelectorAll<HTMLElement>('[data-parallax]').forEach((d) => {
      const k = parseFloat(d.dataset.parallax || '1')
      gsap.fromTo(d, { yPercent: 14 * k }, { yPercent: -6 * k, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'top top', scrub: true } })
    })

    const info = c.querySelectorAll('.case-info > *')
    gsap.from(info, {
      autoAlpha: 0, y: 40, duration: 1.1, stagger: 0.06, ease: 'expo.out',
      scrollTrigger: { trigger: c, start: 'top 55%', toggleActions: 'play none none reverse' },
    })

    const counter = c.querySelector<HTMLElement>('[data-count]')
    if (counter) {
      const target = Number(counter.dataset.count)
      const v = { n: 0 }
      gsap.to(v, {
        n: target, duration: 2.2, ease: 'power3.out',
        onUpdate: () => { counter.textContent = nf.format(Math.round(v.n)) },
        scrollTrigger: { trigger: c, start: 'top 45%', toggleActions: 'play none none reset' },
      })
    }
  })
}

/** Other projects: a floating preview follows the cursor, tilting with its velocity. */
function moreList(root: HTMLElement) {
  const rows = gsap.utils.toArray<HTMLElement>(root.querySelectorAll('.more-row'))
  // plays once and then clears its inline styles, so the CSS hover dimming keeps working
  gsap.from(rows, {
    autoAlpha: 0, y: 30, duration: 1, stagger: 0.08, ease: 'expo.out', clearProps: 'opacity,visibility,transform',
    scrollTrigger: { trigger: root.querySelector('.more-list'), start: 'top 85%', once: true },
  })

  const preview = root.querySelector<HTMLElement>('.preview')
  if (!preview || !matchMedia('(pointer: fine)').matches) return
  // ScrollSmoother transforms #smooth-content, which would make `position: fixed` relative to it
  document.body.append(preview)
  const cards = new Map(Array.from(preview.querySelectorAll<HTMLElement>('.preview-card')).map((c) => [c.dataset.for!, c]))
  const w = () => preview.offsetWidth
  const h = () => preview.offsetHeight
  const xTo = gsap.quickTo(preview, 'x', { duration: 0.6, ease: 'power3.out' })
  const yTo = gsap.quickTo(preview, 'y', { duration: 0.6, ease: 'power3.out' })
  const rTo = gsap.quickTo(preview, 'rotation', { duration: 0.8, ease: 'power3.out' })
  let lastX = 0

  const list = root.querySelector<HTMLElement>('.more-list')!
  list.addEventListener('pointermove', (e) => {
    xTo(e.clientX - w() / 2 + 40)
    yTo(e.clientY - h() / 2)
    rTo(gsap.utils.clamp(-8, 8, (e.clientX - lastX) * 0.4))
    lastX = e.clientX
  })
  rows.forEach((row) => {
    row.addEventListener('pointerenter', () => {
      cards.forEach((c, k) => c.classList.toggle('is-on', k === row.dataset.preview))
      gsap.to(preview, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' })
    })
  })
  list.addEventListener('pointerleave', () => {
    gsap.to(preview, { autoAlpha: 0, scale: 0.85, duration: 0.4, ease: 'power2.out', overwrite: 'auto' })
    rTo(0)
  })
}

export function initPortfolio(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('.work')
  if (!root) return
  if (reduced) return
  headReveal(root)
  caseStack(root)
  moreList(root)
}
