import './styles/main.css'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollSmoother } from 'gsap/ScrollSmoother'
import { SplitText } from 'gsap/SplitText'
import { createStage } from './three/stage'
import { initHero } from './hero'
import { initFooter } from './footer'
import { initPortfolio } from './portfolio'
import { initServices } from './services'
import { initProcess } from './process'
import { initContact } from './contact'
import { customCursor, magnetic, smoothAnchors, startClock, wireWhatsapp } from './ui'

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText)

// The hero is a story that starts at the top: don't let the browser restore a mid-scroll position.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

// `?motion=1` forces the full animation even when the OS asks for reduced motion (handy for review).
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches && !new URLSearchParams(location.search).has('motion')
const coarse = matchMedia('(pointer: coarse)').matches

wireWhatsapp()
startClock()

const stage = createStage(document.querySelector<HTMLCanvasElement>('#webgl')!, { coarse })
gsap.ticker.add((time) => stage.render(time))
if (import.meta.env.DEV) Object.assign(window, { __stage: stage })

if (!reduced) {
  ScrollSmoother.create({ wrapper: '#smooth-wrapper', content: '#smooth-content', smooth: 1.15, effects: false })
}

// Fonts drive line breaks and SplitText, so wait for them, but never longer than 2.5 s.
Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]).then(() => {
  initHero(stage, reduced)
  initPortfolio(reduced)
  initServices(reduced)
  initProcess(reduced)
  initContact(reduced)
  initFooter(stage, reduced)
  magnetic()
  customCursor()
  document.documentElement.classList.remove('is-loading')
  ScrollTrigger.refresh()
  smoothAnchors()
})
