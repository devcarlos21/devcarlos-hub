// Motion / layout conditions. One source of truth for "reduced", "mobile" and "fine pointer".
// OS media queries are tracked with gsap.matchMedia(); the header "Animaciones" toggle overrides
// the OS preference (persisted in localStorage).
import { gsap } from 'gsap'
import { readStore, writeStore } from './util'

const MOTION_KEY = 'torre:motion' // 'on' | 'off' | null (= follow OS)

export interface Conditions {
  /** Effective: user toggle if set, else prefers-reduced-motion. */
  reduced: boolean
  osReduced: boolean
  mobile: boolean
  finePointer: boolean
}

type Listener = (c: Conditions) => void
const listeners = new Set<Listener>()

let manual = readStore('local', MOTION_KEY) as 'on' | 'off' | null
if (manual !== 'on' && manual !== 'off') manual = null

export const conditions: Conditions = {
  reduced: false,
  osReduced: false,
  mobile: false,
  finePointer: false,
}

function recompute(): void {
  conditions.reduced = manual ? manual === 'off' : conditions.osReduced
  document.documentElement.classList.toggle('motion-off', conditions.reduced)
  listeners.forEach((fn) => fn(conditions))
}

export function initPrefs(): void {
  const mm = gsap.matchMedia()
  mm.add(
    {
      reduce: '(prefers-reduced-motion: reduce)',
      mobile: '(max-width: 767px)',
      fine: '(hover: hover) and (pointer: fine)',
    },
    (ctx) => {
      const c = ctx.conditions as { reduce: boolean; mobile: boolean; fine: boolean }
      conditions.osReduced = c.reduce
      conditions.mobile = c.mobile
      conditions.finePointer = c.fine
      recompute()
    },
  )
}

export function onConditions(fn: Listener): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function setMotion(on: boolean): void {
  // Store only when it differs from the OS default, so OS changes keep working otherwise.
  manual = on === !conditions.osReduced ? null : on ? 'on' : 'off'
  writeStore('local', MOTION_KEY, manual)
  recompute()
}
