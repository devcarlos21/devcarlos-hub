// Hash router: '' | '#' | '#/' = building, '#/{id}' = room, '#room-{id}' = alias (quick-view
// anchors / no-JS links). Other hashes (#main …) are left to the browser.
// Transitions are serialised: while one runs, hash changes are only recorded; when it ends the
// router reconciles with the *latest* hash, so rapid clicks / back presses never stack up.
import type { RoomId } from '../content'
import { toast } from './a11y'
import { ui } from './copy'
import { isRoomId } from './floors'
import { closeRoom, isBusy, openRoom, rideElevator } from './transitions'

export type View = 'building' | RoomId
export type Target = { kind: 'building' } | { kind: 'room'; id: RoomId } | { kind: 'invalid' } | { kind: 'ignore' }

export function parse(hash: string): Target {
  if (hash === '' || hash === '#' || hash === '#/') return { kind: 'building' }
  if (hash.startsWith('#/')) {
    let id: string
    try {
      id = decodeURIComponent(hash.slice(2)).replace(/\/+$/, '').toLowerCase()
    } catch {
      return { kind: 'invalid' } // malformed escape, e.g. #/%E0%A4%A
    }
    if (id === '') return { kind: 'building' }
    return isRoomId(id) ? { kind: 'room', id } : { kind: 'invalid' }
  }
  const alias = /^#room-([a-z]+)$/.exec(hash)
  if (alias && isRoomId(alias[1])) return { kind: 'room', id: alias[1] }
  return { kind: 'ignore' }
}

interface RouterDeps {
  isQuick(): boolean
  /** Quick mode: routes scroll to sections instead of animating. */
  onQuickRoute(t: Target): void
  /** Decides whether the first room open is a deep link (short door-open). */
  isDeepLinkStart(): boolean
}

let deps: RouterDeps
let view: View = 'building'
let looping = false
let first = true
/** While held (intro playing), hash changes are recorded but not acted on. */
let held = false
/** Steps back to the nearest building entry in history; -1 = none (deep-link chain). */
let depth = 0

export const currentView = (): View => view

/** Forget the current room without animating (mode switch). */
export function resetView(): void {
  view = 'building'
}

function stampHistory(t: Target): void {
  if (t.kind === 'ignore') return
  const st = history.state as { torre?: unknown } | null
  if (st && typeof st.torre === 'number') {
    depth = st.torre
    return
  }
  depth = t.kind === 'building' ? 0 : depth >= 0 && !first ? depth + 1 : -1
  history.replaceState({ ...(st ?? {}), torre: depth }, '')
}

/** Normalise the URL and return the view it asks for (null = not a route). */
function resolve(): View | null {
  let t = parse(location.hash)
  if (t.kind === 'ignore') return null
  if (t.kind === 'invalid') {
    history.replaceState({ torre: 0 }, '', '#/')
    depth = 0
    toast(ui.notFound)
    t = { kind: 'building' }
  } else if (t.kind === 'room' && !location.hash.startsWith('#/')) {
    history.replaceState(history.state, '', `#/${t.id}`)
  }
  return t.kind === 'room' ? t.id : 'building'
}

/** Hold routing (e.g. during the intro); release() reconciles with the latest hash. */
export function hold(): void {
  held = true
}
export function release(): Promise<void> {
  held = false
  return reconcile()
}

export async function reconcile(): Promise<void> {
  if (held) return
  if (deps.isQuick()) {
    const t = parse(location.hash)
    if (t.kind === 'invalid') {
      history.replaceState(null, '', '#/')
      toast(ui.notFound)
    }
    deps.onQuickRoute(t)
    first = false
    return
  }
  if (looping || isBusy()) return
  looping = true
  try {
    for (let guard = 0; guard < 12; guard++) {
      const want = resolve()
      if (want === null || want === view) break
      const from = view
      if (want === 'building') await closeRoom(from as RoomId)
      else if (from === 'building') await openRoom(want, { deepLink: first && deps.isDeepLinkStart() })
      else await rideElevator(from, want)
      view = want
      first = false
    }
  } finally {
    looping = false
    first = false
  }
}

/** "Al pasillo": go back in history when the building entry is behind us, else push it. */
export function goToHall(): void {
  if (depth > 0) history.go(-depth)
  else location.hash = '#/'
}

export function initRouter(d: RouterDeps): void {
  deps = d
  window.addEventListener('hashchange', () => {
    stampHistory(parse(location.hash))
    void reconcile()
  })
  stampHistory(parse(location.hash))
}
