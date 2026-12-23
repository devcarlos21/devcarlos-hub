// PB · Lobby — key results count up on enter.
import { countUp, setMotion } from '../motion'
import type { RoomEnhancer } from '../types'

export function enhance(el: HTMLElement): RoomEnhancer {
  let stop: (() => void) | null = null
  return {
    enter({ reduced }) {
      stop?.()
      setMotion(el, !reduced)
      stop = countUp(el, { reduced, duration: 1200 })
    },
    leave() {
      stop?.()
      stop = null
      setMotion(el, false)
    },
  }
}
