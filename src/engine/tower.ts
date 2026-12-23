// Tower scene behaviour. Markup is static (src/engine/markup.ts); this adds parallax,
// arrow-key floor navigation and lookups used by transitions / intro.
import { gsap } from 'gsap'
import type { RoomId } from '../content'
import { conditions, onConditions } from './prefs'
import { $, $$ } from './util'

export const worldEl = (): HTMLElement => $('#world')

export function floorLink(id: RoomId): HTMLAnchorElement | null {
  return document.querySelector<HTMLAnchorElement>(`.floor[data-floor="${id}"]`)
}

export function doorOf(id: RoomId): HTMLElement | null {
  return floorLink(id)?.querySelector<HTMLElement>('[data-door]') ?? null
}

/** Floors in visual bottom-up order for the intro draw (B1, PB … PH). */
export function levelsBottomUp(): HTMLElement[] {
  return $$('.level').sort((a, b) => Number(a.dataset.level) - Number(b.dataset.level))
}

let parallaxOff: (() => void) | null = null

function enableParallax(): void {
  if (parallaxOff) return
  const far = $('.skyline--far')
  const near = $('.skyline--near')
  const fx = gsap.quickTo(far, 'x', { duration: 0.9, ease: 'power3' })
  const fy = gsap.quickTo(far, 'y', { duration: 0.9, ease: 'power3' })
  const nx = gsap.quickTo(near, 'x', { duration: 0.9, ease: 'power3' })
  const ny = gsap.quickTo(near, 'y', { duration: 0.9, ease: 'power3' })
  const onMove = (e: PointerEvent): void => {
    if (document.body.classList.contains('room-open')) return
    const dx = e.clientX / window.innerWidth - 0.5
    const dy = e.clientY / window.innerHeight - 0.5
    fx(dx * -8)
    fy(dy * -3)
    nx(dx * -16)
    ny(dy * -5)
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  parallaxOff = () => {
    window.removeEventListener('pointermove', onMove)
    gsap.set([far, near], { clearProps: 'transform' })
    parallaxOff = null
  }
}

function syncParallax(): void {
  const want = !conditions.mobile && conditions.finePointer && !conditions.reduced
  if (want) enableParallax()
  else parallaxOff?.()
}

/** ↑/↓ (and Home/End) move focus between floors; Tab still works as usual. */
function arrowNav(): void {
  const nav = $('.tower__nav')
  nav.addEventListener('keydown', (e) => {
    const current = (e.target as HTMLElement).closest<HTMLAnchorElement>('.floor')
    if (!current) return
    const order = levelsBottomUp().map((l) => l.querySelector<HTMLAnchorElement>('.floor')!)
    const i = order.indexOf(current)
    let next: HTMLAnchorElement | undefined
    if (e.key === 'ArrowUp') next = order[i + 1]
    else if (e.key === 'ArrowDown') next = order[i - 1]
    else if (e.key === 'Home') next = order[order.length - 1]
    else if (e.key === 'End') next = order[0]
    if (!next) return
    e.preventDefault()
    next.focus()
  })
}

export function initTower(): void {
  arrowNav()
  syncParallax()
  onConditions(syncParallax)
}
