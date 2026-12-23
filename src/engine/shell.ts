// Room shell: hosts the pre-rendered <section class="room-content"> (moved, never re-rendered),
// the top bar, the elevator panel / mobile bottom sheet, and the enhancer lifecycle.
import type { RoomId } from '../content'
import { enhanceRoom } from '../rooms/browser'
import type { RoomEnhancer } from '../rooms/types'
import { ui } from './copy'
import { floorName, getFloor, quickOrder } from './floors'
import { conditions } from './prefs'
import { $, $$ } from './util'

const enhancers = new Map<RoomId, RoomEnhancer>()
const entered = new Set<RoomId>()
const placeholders = new Map<RoomId, Comment>()

export const shellEl = (): HTMLElement => $('#room-shell')
const stage = (): HTMLElement => $('#room-stage')

let mounted: RoomId | null = null
let sheetOpen = false

export function sectionOf(id: RoomId): HTMLElement | null {
  return document.getElementById(`room-${id}`)
}

/** Put sections in reading order (PB … PH, B1) and leave a placeholder before each one. */
export function initShell(onBack: () => void): void {
  const rooms = $('#rooms')
  for (const f of quickOrder) {
    const sec = sectionOf(f.id)
    if (!sec) continue
    rooms.appendChild(sec)
    const ph = document.createComment(`room:${f.id}`)
    rooms.insertBefore(ph, sec)
    placeholders.set(f.id, ph)
  }

  $('#room-back').addEventListener('click', onBack)
  $('#room-elev-toggle').addEventListener('click', () => setSheet(!sheetOpen))
  $('#sheet-scrim').addEventListener('click', () => setSheet(false))
  $('#elev-panel').addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setSheet(false)
  })
}

export function isSheetOpen(): boolean {
  return sheetOpen
}

export function setSheet(open: boolean): void {
  sheetOpen = open && conditions.mobile
  const panel = $('#elev-panel')
  $('#room-elev-toggle').setAttribute('aria-expanded', String(sheetOpen))
  panel.classList.toggle('is-open', sheetOpen)
  $('#sheet-scrim').hidden = !sheetOpen
  if (sheetOpen) (panel.querySelector<HTMLElement>('[aria-current]') ?? panel.querySelector<HTMLElement>('a'))?.focus()
  else if (open === false && document.activeElement && panel.contains(document.activeElement)) $('#room-elev-toggle').focus()
}

function updateChrome(id: RoomId): void {
  const f = getFloor(id)
  $('#room-plate').textContent = `${floorName(f)} · ${f.label}`.toUpperCase()
  for (const a of $$('[data-elev]')) {
    const target = getFloor(a.dataset.elev as RoomId)
    const here = target.id === id
    if (here) {
      a.setAttribute('aria-current', 'page')
      a.setAttribute('aria-label', `${floorName(target)}: ${target.label}. ${ui.here}`)
      a.removeAttribute('title')
    } else {
      a.removeAttribute('aria-current')
      const verb = target.level > f.level ? ui.goUp(target.code) : ui.goDown(target.code)
      a.setAttribute('aria-label', `${verb}: ${target.label}`)
      a.title = verb
    }
  }
}

/** Move the section into the stage. Returns it (null if rooms didn't render it). */
export function mount(id: RoomId): HTMLElement | null {
  if (mounted === id) return sectionOf(id)
  if (mounted) unmount()
  const sec = sectionOf(id)
  updateChrome(id)
  if (sec) stage().appendChild(sec)
  shellEl().setAttribute('aria-labelledby', `h-${id}`)
  shellEl().scrollTop = 0
  mounted = id
  return sec
}

/** Return the mounted section to its place in #rooms. */
export function unmount(): void {
  if (!mounted) return
  const sec = sectionOf(mounted)
  const ph = placeholders.get(mounted)
  if (sec && ph?.parentNode) ph.parentNode.insertBefore(sec, ph.nextSibling)
  mounted = null
  setSheet(false)
}

export function mountedRoom(): RoomId | null {
  return mounted
}

/* Enhancer lifecycle — enhanceRoom() lazily once per room, enter()/leave() per visit. */

function enhancerFor(id: RoomId): RoomEnhancer | null {
  const existing = enhancers.get(id)
  if (existing) return existing
  const el = sectionOf(id)
  if (!el) return null
  try {
    const enh = enhanceRoom(id, el)
    enhancers.set(id, enh)
    return enh
  } catch (err) {
    console.error(`[torre] enhanceRoom(${id}) failed`, err)
    return null
  }
}

export function enterRoom(id: RoomId): void {
  if (entered.has(id)) return
  const enh = enhancerFor(id)
  entered.add(id)
  try {
    enh?.enter({ reduced: conditions.reduced })
  } catch (err) {
    console.error(`[torre] enter(${id}) failed`, err)
  }
}

export function leaveRoom(id: RoomId): void {
  if (!entered.has(id)) return
  entered.delete(id)
  try {
    enhancers.get(id)?.leave?.()
  } catch (err) {
    console.error(`[torre] leave(${id}) failed`, err)
  }
}

export function leaveAll(): void {
  for (const id of [...entered]) leaveRoom(id)
}

/** Motion preference changed: restart every entered room with the new `reduced` flag. */
export function reenterAll(): void {
  for (const id of [...entered]) {
    leaveRoom(id)
    enterRoom(id)
  }
}

/** Elements to stagger in after a room opens. */
export function revealTargets(sec: HTMLElement | null): HTMLElement[] {
  return sec ? $$('[data-reveal]', sec) : []
}
