import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { whatsappHref } from './config'
import { headReveal } from './portfolio'

type Key = 'nome' | 'empresa' | 'tipo' | 'objetivo' | 'prazo' | 'contato'
const KEYS: Key[] = ['nome', 'empresa', 'tipo', 'objetivo', 'prazo', 'contato']
const REQUIRED: Key[] = ['nome', 'tipo', 'objetivo']
const LABELS: Record<Key, string> = {
  nome: 'Nome', empresa: 'Empresa', tipo: 'Preciso de', objetivo: 'Para', prazo: 'Quando', contato: 'Responder em',
}
const MISSING: Record<string, string> = { nome: 'seu nome', tipo: 'o tipo de projeto', objetivo: 'o que você quer resolver' }
const DRAFT = 'vitapex:brief'
const INTRO = 'Olá, VITApex! Vim pelo site e quero tirar um projeto do papel.'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** Wrap the sentence's own words (not the fields) so they can rise in one by one. */
function splitWords(p: HTMLElement) {
  const words: HTMLElement[] = []
  Array.from(p.childNodes).forEach((n) => {
    if (n.nodeType !== Node.TEXT_NODE || !n.textContent!.trim()) return
    const frag = document.createDocumentFragment()
    n.textContent!.split(/(\s+)/).forEach((part) => {
      if (!part) return
      if (/^\s+$/.test(part)) { frag.append(' '); return }
      const w = document.createElement('span')
      w.className = 'word'
      w.textContent = part
      words.push(w)
      frag.append(w)
    })
    n.replaceWith(frag)
  })
  return words
}

/** A choice blank: a button opening a small listbox, with arrow keys, Enter, Esc and type-to-close. */
function picker(blank: HTMLElement, onPick: () => void) {
  const btn = blank.querySelector<HTMLButtonElement>('.pick')!
  const list = blank.querySelector<HTMLElement>('.pick-list')!
  const opts = Array.from(list.querySelectorAll<HTMLElement>('[role=option]'))
  const id = `pick-${blank.dataset.field}`
  list.id = id
  btn.setAttribute('aria-controls', id)
  opts.forEach((o, i) => { o.id = `${id}-${i}`; o.setAttribute('aria-selected', 'false'); o.dataset.cursor = '' })
  let value = ''
  let active = -1
  let open = false

  const highlight = (i: number) => {
    active = (i + opts.length) % opts.length
    opts.forEach((o, k) => o.classList.toggle('is-active', k === active))
    list.setAttribute('aria-activedescendant', opts[active].id)
  }
  const show = () => {
    if (open) return
    open = true
    btn.setAttribute('aria-expanded', 'true')
    list.classList.remove('is-right')
    gsap.set(list, { autoAlpha: 1 })
    // keep the list on screen when the blank sits near the right edge
    if (list.getBoundingClientRect().right > window.innerWidth - 12) list.classList.add('is-right')
    gsap.fromTo(list, { y: -10, scale: 0.97, transformOrigin: '20% 0%' }, { y: 0, scale: 1, duration: 0.45, ease: 'expo.out' })
    gsap.fromTo(opts, { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.03, ease: 'expo.out' })
    highlight(Math.max(0, opts.findIndex((o) => o.dataset.value === value)))
    list.focus({ preventScroll: true })
  }
  const hide = (refocus = true) => {
    if (!open) return
    open = false
    btn.setAttribute('aria-expanded', 'false')
    gsap.to(list, { autoAlpha: 0, y: -6, duration: 0.2, ease: 'power2.in', overwrite: true })
    if (refocus) btn.focus({ preventScroll: true })
  }
  const set = (v: string, quiet = false) => {
    value = v
    const o = opts.find((x) => x.dataset.value === v)
    opts.forEach((x) => x.setAttribute('aria-selected', String(x === o)))
    btn.textContent = o ? o.dataset.value! : btn.dataset.placeholder!
    btn.classList.toggle('is-set', !!o)
    blank.classList.toggle('is-filled', !!o)
    if (!quiet) {
      gsap.fromTo(btn, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'expo.out' })
      onPick()
    }
  }
  const choose = (i: number) => { set(opts[i].dataset.value!); hide() }

  btn.addEventListener('click', () => (open ? hide() : show()))
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show() }
  })
  list.addEventListener('keydown', (e) => {
    const k = e.key
    if (k === 'ArrowDown') { e.preventDefault(); highlight(active + 1) }
    else if (k === 'ArrowUp') { e.preventDefault(); highlight(active - 1) }
    else if (k === 'Home') { e.preventDefault(); highlight(0) }
    else if (k === 'End') { e.preventDefault(); highlight(opts.length - 1) }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(active) }
    else if (k === 'Escape') { e.preventDefault(); hide() }
    else if (k === 'Tab') hide(false)
  })
  opts.forEach((o, i) => {
    o.addEventListener('pointerenter', () => highlight(i))
    o.addEventListener('click', () => choose(i))
  })
  document.addEventListener('pointerdown', (e) => { if (open && !blank.contains(e.target as Node)) hide(false) })
  list.addEventListener('focusout', (e) => { if (open && !blank.contains(e.relatedTarget as Node)) hide(false) })

  return { get: () => value, set, focus: () => btn.focus() }
}

export function initContact(reduced: boolean) {
  const root = document.querySelector<HTMLElement>('.contact')
  if (!root) return
  const form = root.querySelector<HTMLFormElement>('.brief')!
  const text = root.querySelector<HTMLElement>('.brief-text')!
  const area = form.querySelector<HTMLTextAreaElement>('textarea[name=sobre]')!
  const bubble = root.querySelector<HTMLElement>('.bubble-text')!
  const count = root.querySelector<HTMLElement>('.brief-count')!
  const dots = Array.from(root.querySelectorAll<HTMLElement>('.brief-dots i'))
  const error = root.querySelector<HTMLElement>('.brief-error')!
  const done = root.querySelector<HTMLElement>('.brief-done')!
  const retry = root.querySelector<HTMLAnchorElement>('.brief-retry')!
  const blanks = new Map(Array.from(root.querySelectorAll<HTMLElement>('.blank')).map((b) => [b.dataset.field as Key, b]))

  const inputs = new Map<Key, HTMLInputElement>()
  const picks = new Map<Key, ReturnType<typeof picker>>()
  blanks.forEach((b, k) => {
    const input = b.querySelector('input')
    if (input) inputs.set(k, input)
    else picks.set(k, picker(b, () => update()))
  })

  const read = (k: Key) => (inputs.get(k)?.value ?? picks.get(k)?.get() ?? '').trim()

  const message = () => {
    const lines = KEYS.filter((k) => read(k)).map((k) => `*${LABELS[k]}:* ${read(k)}`)
    const about = area.value.trim()
    return [INTRO, '', ...lines, ...(about ? ['', '*Sobre a ideia:*', about] : [])].join('\n')
  }

  // the preview shows exactly what will be sent, with the still-empty blanks as faint holes
  const preview = () => {
    const rows = KEYS.map((k) => {
      const v = read(k)
      return `<b>${LABELS[k]}:</b> ${v ? esc(v) : '<span class="hole">—</span>'}`
    })
    const about = area.value.trim()
    bubble.innerHTML = [esc(INTRO), '', ...rows, ...(about ? ['', '<b>Sobre a ideia:</b>', esc(about)] : [])].join('\n')
  }

  const missingText = () => {
    const names = REQUIRED.filter((k) => !read(k)).map((k) => MISSING[k])
    if (!names.length) return ''
    return names.length > 1 ? `Faltam ${names.slice(0, -1).join(', ')} e ${names.at(-1)}.` : `Falta ${names[0]}.`
  }

  let lastFilled = -1
  function update() {
    inputs.forEach((input, k) => {
      const b = blanks.get(k)!
      b.querySelector('.blank-mirror')!.textContent = input.value || input.placeholder
      b.classList.toggle('is-filled', !!input.value.trim())
    })
    blanks.forEach((b, k) => { if (read(k)) b.classList.remove('is-invalid') })
    if (error.textContent) error.textContent = missingText()
    const filled = KEYS.filter((k) => read(k)).length
    count.textContent = String(filled).padStart(2, '0')
    dots.forEach((d, i) => d.classList.toggle('is-on', i < filled))
    if (filled > lastFilled && lastFilled >= 0 && !reduced) gsap.fromTo(dots[filled - 1], { scale: 2.4 }, { scale: 1.25, duration: 0.6, ease: 'expo.out', clearProps: 'scale' })
    lastFilled = filled
    preview()
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify({ ...Object.fromEntries(KEYS.map((k) => [k, read(k)])), sobre: area.value }))
    } catch { /* storage may be unavailable (private mode) */ }
  }

  let refreshCall: gsap.core.Tween | undefined
  const grow = () => {
    const before = area.offsetHeight
    area.style.height = 'auto'
    area.style.height = `${area.scrollHeight}px`
    // the page below moved: let the pins re-measure once typing settles
    if (area.offsetHeight !== before) { refreshCall?.kill(); refreshCall = gsap.delayedCall(0.4, () => ScrollTrigger.refresh()) }
  }

  // restore a draft from this visit (e.g. after opening WhatsApp and coming back)
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT) || 'null')
    if (d) {
      inputs.forEach((input, k) => { input.value = d[k] || '' })
      picks.forEach((p, k) => { if (d[k]) p.set(d[k], true) })
      area.value = d.sobre || ''
    }
  } catch { /* ignore a malformed draft */ }

  inputs.forEach((input) => input.addEventListener('input', update))
  area.addEventListener('input', () => { grow(); update() })
  // Enter in a blank jumps to the next blank instead of submitting
  const order = Array.from(text.querySelectorAll<HTMLElement>('input, .pick'))
  order.forEach((el, i) => el.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key !== 'Enter' || el instanceof HTMLButtonElement) return
    e.preventDefault()
    ;(order[i + 1] ?? area).focus()
  }))

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const missing = REQUIRED.filter((k) => !read(k))
    if (missing.length) {
      missing.forEach((k) => {
        const b = blanks.get(k)!
        b.classList.add('is-invalid')
        b.classList.remove('is-shake'); void b.offsetWidth; b.classList.add('is-shake')
      })
      error.textContent = missingText()
      const first = missing[0]
      if (inputs.has(first)) inputs.get(first)!.focus()
      else picks.get(first)!.focus()
      return
    }
    const href = whatsappHref(message())
    window.open(href, '_blank', 'noopener')
    retry.href = href
    done.hidden = false
    if (!reduced) gsap.fromTo(done, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out' })
  })

  update()
  grow()

  const words = splitWords(text)

  // the message preview stays in view while the sentence is filled in (sticky can't work inside the smoother)
  const side = root.querySelector<HTMLElement>('.brief-side')!
  const main = root.querySelector<HTMLElement>('.brief-main')!
  gsap.matchMedia().add('(min-width: 961px)', () => {
    ScrollTrigger.create({
      trigger: side, start: 'top 14%', endTrigger: main, end: () => `bottom ${window.innerHeight * 0.14 + side.offsetHeight}px`,
      pin: true, pinSpacing: false, invalidateOnRefresh: true,
    })
  })

  if (reduced) return

  headReveal(root)
  const lines = Array.from(blanks.values())
  gsap.set(words, { autoAlpha: 0, yPercent: 60 })
  gsap.set(lines, { '--line-s': 0 })
  gsap.set(root.querySelectorAll('.blank input, .pick'), { autoAlpha: 0 })
  gsap.set(root.querySelectorAll('.brief-more, .brief-card, .brief-alt'), { autoAlpha: 0, y: 40 })
  gsap.timeline({ scrollTrigger: { trigger: form, start: 'top 78%', once: true } })
    .to(words, { autoAlpha: 1, yPercent: 0, duration: 0.9, stagger: 0.018, ease: 'expo.out' }, 0)
    .to(lines, { '--line-s': 1, duration: 1.1, stagger: 0.12, ease: 'expo.inOut' }, 0.35)
    .to(root.querySelectorAll('.blank input, .pick'), { autoAlpha: 1, duration: 0.6, stagger: 0.12 }, 0.7)
    .to(root.querySelectorAll('.brief-card, .brief-alt'), { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.1, ease: 'expo.out' }, 0.3)
    .to(root.querySelector('.brief-more'), { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out' }, 0.9)
}
