import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { SplitText } from 'gsap/SplitText'
import { CONTACT_LINKS } from './config'
import type { Stage } from './three/stage'

function fillContacts() {
  document.querySelectorAll<HTMLElement>('[data-contact]').forEach((el) => {
    const c = CONTACT_LINKS[el.dataset.contact!]
    if (!c) return
    el.textContent = c.text
    if (el instanceof HTMLAnchorElement && c.href) {
      el.href = c.href
      if (c.href.startsWith('http')) { el.target = '_blank'; el.rel = 'noopener' }
    }
  })
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()) })
}

function backToTop() {
  document.querySelector('[data-totop]')?.addEventListener('click', () => {
    const smoother = ScrollSmoother.get()
    if (smoother) smoother.scrollTo(0, true)
    else window.scrollTo({ top: 0, behavior: 'smooth' })
  })
}

/** Size the giant wordmark so it spans the full width, edge to edge. */
function fitWordmark(box: HTMLElement) {
  const layer = box.querySelector<HTMLElement>('.fm-outline')!
  const fit = () => {
    box.style.fontSize = ''
    const range = document.createRange()
    range.selectNodeContents(layer)
    const textW = range.getBoundingClientRect().width
    const fs = parseFloat(getComputedStyle(box).fontSize)
    if (textW > 0) box.style.fontSize = `${(fs * box.clientWidth * 0.985) / textW}px`
  }
  fit()
  return fit
}

/** The light in the filled layer follows the cursor across the outline. */
function spotlight(box: HTMLElement) {
  if (!matchMedia('(pointer: fine)').matches) return
  const footer = box.closest('footer')!
  const pos = { x: 50, y: 120 }
  const apply = () => { box.style.setProperty('--mx', `${pos.x}%`); box.style.setProperty('--my', `${pos.y}%`) }
  footer.addEventListener('pointermove', (e) => {
    const r = box.getBoundingClientRect()
    gsap.to(pos, { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, duration: 0.8, ease: 'power3.out', onUpdate: apply, overwrite: true })
  })
  footer.addEventListener('pointerleave', () => gsap.to(pos, { x: 50, y: 120, duration: 1.2, ease: 'power2.inOut', onUpdate: apply, overwrite: true }))
}

export function initFooter(stage: Stage, reduced: boolean) {
  fillContacts()
  backToTop()
  const footer = document.querySelector<HTMLElement>('.footer')!
  const mark = footer.querySelector<HTMLElement>('.footer-mark')!
  const refit = fitWordmark(mark)
  window.addEventListener('resize', refit)
  spotlight(mark)

  // The constellation returns: it slides back down from above and rebuilds beside the headline.
  ScrollTrigger.create({
    trigger: footer,
    start: 'top bottom',
    end: 'top 15%',
    scrub: reduced ? false : true,
    onUpdate: (self) => stage.setReprise(reduced ? (self.progress > 0 ? 1 : 0) : self.progress),
  })

  // once rebuilt, the mark is pinned to the footer content and scrolls with it
  ScrollTrigger.create({
    trigger: footer,
    start: 'top 15%',
    end: 'bottom bottom',
    onUpdate: (self) => stage.setFooterScroll((self.progress * (self.end - self.start)) / window.innerHeight),
    onLeaveBack: () => stage.setFooterScroll(0),
  })

  if (reduced) return

  const chars = SplitText.create(footer.querySelectorAll('.fm-layer'), { type: 'chars', charsClass: 'char' }).chars
  gsap.set(footer.querySelectorAll('.footer-title .line-inner'), { yPercent: 108 })
  gsap.set(footer.querySelectorAll('[data-reveal]'), { autoAlpha: 0, y: 28 })

  gsap.timeline({ scrollTrigger: { trigger: footer, start: 'top 55%', toggleActions: 'play none none reverse' } })
    .to(footer.querySelector('.footer-label'), { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 0)
    .to(footer.querySelectorAll('.footer-title .line-inner'), { yPercent: 0, duration: 1.4, stagger: 0.1, ease: 'expo.out' }, 0.05)
    .to(footer.querySelectorAll('.footer-lead, .footer-ctas'), { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.1, ease: 'expo.out' }, 0.45)

  gsap.to(footer.querySelectorAll('.footer-col'), {
    autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: 'expo.out',
    scrollTrigger: { trigger: footer.querySelector('.footer-grid'), start: 'top 88%', toggleActions: 'play none none reverse' },
  })

  // the giant name rises out of the page edge as the visitor reaches the very bottom
  const half = chars.length / 2
  gsap.fromTo(chars, { yPercent: 105 }, {
    yPercent: 0, ease: 'none', stagger: (i) => (i % half) * 0.06,
    scrollTrigger: { trigger: mark, start: 'top bottom', end: 'bottom bottom', scrub: 0.8 },
  })
}
