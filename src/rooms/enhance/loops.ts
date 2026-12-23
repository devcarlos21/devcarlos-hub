// Rooms whose motion is pure CSS (infra packets + rack LEDs, stack cat, garage wheels):
// the enhancer only flips the [data-motion] gate.
import { setMotion } from '../motion'
import type { RoomEnhancer } from '../types'

export function enhance(el: HTMLElement): RoomEnhancer {
  return {
    enter({ reduced }) {
      setMotion(el, !reduced)
    },
    leave() {
      setMotion(el, false)
    },
  }
}
