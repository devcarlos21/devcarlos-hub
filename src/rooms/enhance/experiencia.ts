// 01 · Experiencia — the stage route draws in and the time controls pop in.
import { cancelAll, drawStrokes, popIn, setMotion } from '../motion'
import type { RoomEnhancer } from '../types'

export function enhance(el: HTMLElement): RoomEnhancer {
  const anims: Animation[] = []
  return {
    enter({ reduced }) {
      cancelAll(anims)
      setMotion(el, !reduced)
      if (reduced) return
      anims.push(
        ...drawStrokes(el.querySelectorAll<SVGGeometryElement>('.xp-route__path'), { reduced, duration: 1400, delay: 150 }),
        ...popIn(el.querySelectorAll('.xp-route__tc'), { reduced, delay: 450, step: 500 }),
        ...drawStrokes(el.querySelectorAll<SVGGeometryElement>('.xp-leg__path'), { reduced, duration: 900, delay: 200 }),
      )
    },
    leave() {
      cancelAll(anims)
      setMotion(el, false)
    },
  }
}
