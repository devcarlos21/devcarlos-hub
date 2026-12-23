// 02 · Proyectos — entrance only: shutters start closed and roll up one after another,
// then stay open. Content is never hidden at rest; reduced motion skips the shutters entirely.
import type { RoomEnhancer } from '../types'

const FIRST_DELAY = 450
const STAGGER = 120

export function enhance(el: HTMLElement): RoomEnhancer {
  const bays = Array.from(el.querySelectorAll<HTMLElement>('.pj-bay'))
  const timers: number[] = []

  const clear = (): void => {
    for (const id of timers.splice(0)) window.clearTimeout(id)
  }

  const reset = (): void => {
    clear()
    el.classList.remove('pj-armed', 'pj-arming')
    for (const b of bays) b.classList.remove('is-open')
  }

  return {
    enter({ reduced }) {
      reset()
      if (reduced) return
      // Close instantly (no transition), then raise each shutter with a stagger.
      el.classList.add('pj-armed', 'pj-arming')
      void el.offsetWidth
      el.classList.remove('pj-arming')
      bays.forEach((b, i) => {
        timers.push(window.setTimeout(() => b.classList.add('is-open'), FIRST_DELAY + i * STAGGER))
      })
    },
    leave() {
      reset()
    },
  }
}
