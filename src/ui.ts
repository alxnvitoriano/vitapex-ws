import gsap from 'gsap'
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
