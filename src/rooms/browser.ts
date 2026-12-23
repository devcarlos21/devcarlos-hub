// Browser entry for rooms: styles + enhancers only (no render strings ship to the client).
// The engine imports `enhanceRoom` from here.
import '../styles/rooms.css'
import type { RoomId } from '../content'
import { enhance as contacto } from './enhance/contacto'
import { enhance as experiencia } from './enhance/experiencia'
import { enhance as loops } from './enhance/loops'
import { enhance as perfil } from './enhance/perfil'
import { enhance as proyectos } from './enhance/proyectos'
import type { EnhanceRoom, RoomEnhancer } from './types'

const NOOP: RoomEnhancer = { enter() {} }

const ENHANCERS: Partial<Record<RoomId, (el: HTMLElement) => RoomEnhancer>> = {
  perfil,
  experiencia,
  proyectos,
  infra: loops,
  stack: loops,
  contacto,
  garage: loops,
}

export const enhanceRoom: EnhanceRoom = (id, el) => {
  const make = ENHANCERS[id]
  if (!make) return NOOP
  // An enhancement failure must never break the room: the static HTML stays readable.
  const guard = (phase: string, fn: () => void): void => {
    try {
      fn()
    } catch (err) {
      console.error(`[rooms] ${phase}(${id}) failed`, err)
    }
  }
  let inner: RoomEnhancer = NOOP
  guard('enhance', () => {
    inner = make(el)
  })
  return {
    enter: (opts) => guard('enter', () => inner.enter(opts)),
    leave: () => guard('leave', () => inner.leave?.()),
  }
}
