// Live regions, toasts, inert + scroll locking.
import { gsap } from 'gsap'
import { $ } from './util'

let announcer: HTMLElement
let toastEl: HTMLElement
let toastTimer = 0

export function initA11y(): void {
  announcer = $('#announcer')
  toastEl = $('#toast')
}

/** Polite announcement ("Piso 02: Proyectos"). Cleared first so repeats are re-read. */
export function announce(text: string): void {
  announcer.textContent = ''
  window.setTimeout(() => {
    announcer.textContent = text
  }, 60)
}

/** Short status toast. Exported so rooms can reuse it (e.g. "Copiado."). */
export function toast(text: string, ms = 3200): void {
  window.clearTimeout(toastTimer)
  toastEl.textContent = text
  toastEl.classList.add('is-visible')
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove('is-visible')
    window.setTimeout(() => {
      if (!toastEl.classList.contains('is-visible')) toastEl.textContent = ''
    }, 400)
  }, ms)
}

export function setInert(els: Iterable<HTMLElement>, on: boolean): void {
  for (const el of els) el.inert = on
}

export function lockScroll(on: boolean): void {
  document.documentElement.classList.toggle('is-locked', on)
}

/** Focus without scrolling; makes the target programmatically focusable if needed. */
export function focusEl(el: HTMLElement | null | undefined): void {
  if (!el) return
  if (!el.hasAttribute('tabindex') && el.tabIndex < 0) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}

/** Remove transforms / will-change left by tweens so text is never rasterised scaled. */
export function settle(...targets: (Element | Element[] | null | undefined)[]): void {
  const els = targets.flat().filter((t): t is Element => !!t)
  if (els.length) gsap.set(els, { clearProps: 'transform,transformOrigin,willChange,opacity,visibility' })
}
