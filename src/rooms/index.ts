// Rooms — pure HTML renderers. Runs in Node at build time (Vite plugin) and never ships to the
// client: the browser imports ./browser.ts (enhancers + CSS) instead.
import type { RoomId } from '../content'
import { floors } from '../content'
import { render as contacto } from './render/contacto'
import { render as experiencia } from './render/experiencia'
import { render as formacion } from './render/formacion'
import { render as garage } from './render/garage'
import { render as infra } from './render/infra'
import { render as perfil } from './render/perfil'
import { render as proyectos } from './render/proyectos'
import { render as stack } from './render/stack'
import type { RenderRoom } from './types'

const RENDERERS: Record<RoomId, () => string> = {
  perfil,
  experiencia,
  proyectos,
  infra,
  stack,
  formacion,
  contacto,
  garage,
}

export const renderRoom: RenderRoom = (id) => {
  const render = RENDERERS[id]
  if (!render) throw new Error(`Unknown room: ${String(id)}`)
  return render()
}

/** All rooms in reading order (lobby first, up through the floors, garage last). */
export function renderAllRooms(): string {
  const rank = (lvl: number): number => (lvl < 0 ? 100 : lvl)
  return [...floors]
    .sort((a, b) => rank(a.level) - rank(b.level))
    .map((f) => renderRoom(f.id))
    .join('\n')
}
