import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import type { Stage } from './three/stage'

const pad = (n: number) => String(n).padStart(2, '0')

export function initHero(stage: Stage, reduced: boolean) {
  const { model } = stage
  const hud = {
    nodes: document.querySelector<HTMLElement>('[data-hud="nodes"]')!,
    links: document.querySelector<HTMLElement>('[data-hud="links"]')!,
    coords: document.querySelector<HTMLElement>('[data-hud="coords"]')!,
  }
  let last = ''
  stage.onStats((s) => {
    const key = `${s.nodes}|${s.links}`
    if (key !== last) {
      last = key
      hud.nodes.textContent = pad(s.nodes)
      hud.links.textContent = pad(s.links)
    }
    if (s.cursor) {
      const f = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2)
      hud.coords.textContent = `X ${f(s.cursor.x)} · Y ${f(s.cursor.y)}`
    }
  })

  const outro = document.querySelector<HTMLElement>('.hero-outro')!
  const wordmark = SplitText.create('.wordmark', { type: 'chars', mask: 'chars', charsClass: 'char' })

  if (reduced) {
    model.setIgnite(1)
    stage.setHeroAssemble(1)
    gsap.set('.hero-intro', { autoAlpha: 0 })
    outro.classList.add('is-active')
    return
  }

  // ---- intro: the sky ignites, the headline rises out of its masks -----------------
  const ignite = { v: 0 }
  gsap.set(model.uniforms.dustOpacity, { value: 0 })
  gsap.set('.hero-intro .line-inner', { yPercent: 108 })
  gsap.set(['.hero-kicker', '.hero-aside', '.hud', '.nav'], { autoAlpha: 0 })
  gsap.set(outro, { autoAlpha: 0 })

  const intro = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.15 })
    .to(model.uniforms.dustOpacity, { value: 1, duration: 2.4, ease: 'power2.out' }, 0)
    .to(ignite, { v: 1, duration: 2.6, ease: 'power1.inOut', onUpdate: () => model.setIgnite(ignite.v) }, 0.1)
    .to('.hero-intro .line-inner', { yPercent: 0, duration: 1.5, stagger: 0.09 }, 0.45)
    .to('.hero-kicker', { autoAlpha: 1, duration: 1 }, 0.8)
    .fromTo('.hero-aside', { y: 24 }, { autoAlpha: 1, y: 0, duration: 1.2 }, 1.0)
    .fromTo('.nav', { y: -16 }, { autoAlpha: 1, y: 0, duration: 1.2 }, 1.1)
    .to('.hud', { autoAlpha: 1, duration: 1 }, 1.3)

  // ---- scroll: stars travel, filaments draw, the name appears -----------------------
  const state = { a: 0 }
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.hero',
      start: 'top top',
      end: '+=260%',
      pin: true,
      scrub: 1,
      onUpdate: (self) => {
        // scrolling during the intro: finish it at once so it never fights the scrubbed exit
        if (self.progress > 0.001 && intro.progress() < 1) intro.progress(1)
        outro.classList.toggle('is-active', self.progress > 0.85)
      },
    },
  })
  // explicit fromTo + immediateRender:false so the scrubbed exit never captures the intro's
  // hidden start state (which would hide the headline as soon as the visitor scrolls)
  tl.fromTo('.hero-intro .line-inner', { yPercent: 0 }, { yPercent: -110, stagger: 0.03, duration: 0.2, ease: 'power2.in', immediateRender: false }, 0)
    .fromTo(['.hero-kicker', '.hero-aside', '.scroll-cue'], { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -24, duration: 0.14, ease: 'power1.in', immediateRender: false }, 0)
    .to(state, { a: 1, duration: 0.8, onUpdate: () => stage.setHeroAssemble(state.a) }, 0.04)
    .set(outro, { autoAlpha: 1 }, 0.74)
    .from(wordmark.chars, { yPercent: 115, rotate: 6, duration: 0.12, stagger: 0.014, ease: 'power3.out' }, 0.75)
    .from('.hero-outro .tagline', { autoAlpha: 0, y: 26, duration: 0.1, ease: 'power2.out' }, 0.84)
    .from('.hero-outro .cta', { autoAlpha: 0, y: 26, duration: 0.1, stagger: 0.03, ease: 'power2.out' }, 0.87)
    .to({}, { duration: 0.12 }) // hold the finished frame before releasing the pin

  // the WebGL mark leaves together with the hero once the pin releases
  ScrollTrigger.create({
    trigger: '[data-after-hero]', // the section right after the pinned hero
    start: 'top bottom',
    end: 'top top',
    onUpdate: (self) => stage.setExit(self.progress),
  })

  if (import.meta.env.DEV) Object.assign(window, { __heroTl: tl })

  // top light bar doubles as the page progress indicator
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => gsap.set('.scanbar span', { scaleX: self.progress }),
  })
}
