// Pure helpers over `floors` (no DOM). Used at build time (markup) and at runtime.
import { floors, person, type Floor, type RoomId } from '../content'

/** Document title for the building / quick view. */
export const BASE_TITLE = `${person.name} — ${person.role}`

/** Bottom → top (B1, PB, 01 … PH). */
export const floorsByLevel: readonly Floor[] = [...floors].sort((a, b) => a.level - b.level)

/** Reading order for Vista rápida / CV: PB first, ascending, basements last. */
export const quickOrder: readonly Floor[] = [
  ...floorsByLevel.filter((f) => f.level >= 0),
  ...floorsByLevel.filter((f) => f.level < 0),
]

const byId = new Map<string, Floor>(floors.map((f) => [f.id, f]))

export function isRoomId(id: string): id is RoomId {
  return byId.has(id)
}

export function getFloor(id: RoomId): Floor {
  const f = byId.get(id)
  if (!f) throw new Error(`Unknown floor: ${id}`)
  return f
}

/** "Piso 02" — same pattern for PB / PH / B1 so plates and announcements stay uniform. */
export function floorName(f: Floor): string {
  return `Piso ${f.code}`
}

/** Document title for a room — same format in tower and quick view. */
export function roomTitle(f: Floor): string {
  return `${f.label} · ${floorName(f)} — ${person.name}`
}

/** Codes visited when riding from one floor to another, inclusive (e.g. 02, 03, 04). */
export function ridePath(from: RoomId, to: RoomId): Floor[] {
  const a = getFloor(from).level
  const b = getFloor(to).level
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  const path = floorsByLevel.filter((f) => f.level >= lo && f.level <= hi)
  return a <= b ? path : path.reverse()
}
