import gsap from 'gsap'
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { TIMEZONE, whatsappHref } from './config'

export function wireWhatsapp() {
  document.querySelectorAll<HTMLAnchorElement>('[data-whatsapp]').forEach((a) => {
    a.href = whatsappHref(a.dataset.whatsapp || undefined)
    a.target = '_blank'
    a.rel = 'noopener'
  })
}

export function startClock() {
  const els = document.querySelectorAll<HTMLTimeElement>('[data-clock]')
  if (!els.length) return
  const fmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: TIMEZONE })
  const tick = () => { const t = fmt.format(new Date()); els.forEach((el) => { el.textContent = t }) }
  tick()
  setInterval(tick, 15_000)
}

/** Buttons drift toward the cursor; their label drifts a little further, for depth. */
export function magnetic() {
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const label = el.querySelector<HTMLElement>('.btn-label')
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' })
    const lx = label && gsap.quickTo(label, 'x', { duration: 0.6, ease: 'power3.out' })
    const ly = label && gsap.quickTo(label, 'y', { duration: 0.6, ease: 'power3.out' })
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      xTo(dx * 0.32); yTo(dy * 0.42)
      lx?.(dx * 0.12); ly?.(dy * 0.16)
    })
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); lx?.(0); ly?.(0) })
  })
}

export function customCursor() {
  const root = document.querySelector<HTMLElement>('.cursor')
  if (!root || !matchMedia('(pointer: fine)').matches) return
  const dot = root.querySelector<HTMLElement>('.cursor-dot')!
  const ring = root.querySelector<HTMLElement>('.cursor-ring')!
  const dx = gsap.quickTo(dot, 'x', { duration: 0.08 })
  const dy = gsap.quickTo(dot, 'y', { duration: 0.08 })
  const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' })
  const ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' })
  window.addEventListener('pointermove', (e) => {
    root.classList.add('is-visible')
    dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY)
  }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => root.classList.remove('is-visible'))
  document.addEventListener('pointerover', (e) => {
    const hover = (e.target as Element).closest('a, button, [data-cursor]')
    root.classList.toggle('is-hover', !!hover)
  })
}

/**
 * ScrollSmoother wraps the page in a fixed, overflow-hidden wrapper. The browser's own anchor jumps
 * and focus scrolling would scroll that wrapper instead of the page, desyncing every ScrollTrigger.
 * In-page links glide through the smoother, and any stray wrapper scroll is folded back into it.
 */
/** True while a menu link glides the page: pinned sections let it pass instead of capturing the scroll. */
export const travel = { active: false }

export function glideTo(target: HTMLElement | null) {
  const smoother = ScrollSmoother.get()
  if (!smoother) {
    if (target) target.scrollIntoView({ behavior: 'smooth' })
    else window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  const y = target ? smoother.offset(target, 'top top') : 0
  const dist = Math.abs(y - smoother.scrollTop())
  travel.active = true
  gsap.to(smoother, {
    scrollTop: y, duration: gsap.utils.clamp(0.9, 2.2, 0.6 + dist / 9000), ease: 'power3.inOut', overwrite: true,
    onComplete: () => { travel.active = false },
    onInterrupt: () => { travel.active = false },
  })
}

export function smoothAnchors() {
  const glide = glideTo
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
    if (!a) return
    const id = a.getAttribute('href')!.slice(1)
    const target = id && id !== 'top' ? document.getElementById(id) : null
    if (id && id !== 'top' && !target) return
    e.preventDefault()
    glide(target)
  })

  const wrap = document.querySelector<HTMLElement>('#smooth-wrapper')
  wrap?.addEventListener('scroll', () => {
    const d = wrap.scrollTop
    const smoother = ScrollSmoother.get()
    if (!d || !smoother) return
    wrap.scrollTop = 0
    smoother.scrollTop(smoother.scrollTop() + d)
  })

  // a shared link like /#contato: the page restarts at the top (hero), then glides to the section
  const target = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null
  if (wrap) wrap.scrollTop = 0
  history.replaceState(null, '', location.pathname + location.search)
  if (target) setTimeout(() => glide(target), 400)
}
