// Camera / door / elevator transitions. Each returns a promise that resolves when the target
// state is fully settled (focus moved, transforms cleared, enhancer entered).
// Every transition is interruptible: skip() jumps the running timeline to its end.
//
// Anti-blur: the world is scaled without will-change / force3D so the browser keeps re-rastering
// it, and a crisp "doorway" layer (the same door, drawn at viewport size) is kept glued to the
// zooming door and crossfaded in before the scale gets large. Transforms are cleared at the end.
import { gsap } from 'gsap'
import type { RoomId } from '../content'
import { announce, focusEl, lockScroll, setInert, settle } from './a11y'
import { ui } from './copy'
import { BASE_TITLE, floorName, getFloor, ridePath, roomTitle } from './floors'
import { conditions } from './prefs'
import { enterRoom, leaveRoom, mount, revealTargets, sectionOf, shellEl, unmount } from './shell'
import { doorOf, floorLink, worldEl } from './tower'
import { $, $$ } from './util'

interface Running {
  tl: gsap.core.Timeline
  finish: () => void
}
let running: Running | null = null
let focusTarget: HTMLElement | null = null

export const isBusy = (): boolean => running !== null

/** Jump the running transition to its final state (click / Esc). */
export function skip(): void {
  if (!running) return
  const r = running
  r.tl.progress(1, false)
  r.finish()
}

/** Put focus back where the last transition left it (e.g. after a click-to-skip). */
export function refocus(): void {
  if (focusTarget?.isConnected && document.activeElement !== focusTarget) focusEl(focusTarget)
}

function run(tl: gsap.core.Timeline, onDone: () => void): Promise<void> {
  return new Promise((resolve) => {
    let done = false
    const finish = (): void => {
      if (done) return
      done = true
      tl.kill()
      running = null
      onDone()
      resolve()
    }
    running = { tl, finish }
    tl.eventCallback('onComplete', finish)
    tl.play(0)
  })
}

/* ───────── shared state helpers ───────── */

const header = (): HTMLElement => $('#site-header')
const main = (): HTMLElement => $('#main')
const doorway = (): HTMLElement => $('#doorway')
const frame = (): HTMLElement => $('.doorway__frame')
const leaves = (): [HTMLElement, HTMLElement] => [$('.doorway__leaf--l'), $('.doorway__leaf--r')]

function begin(): void {
  lockScroll(true)
  document.body.classList.add('is-tweening')
  setInert([header(), main(), shellEl()], true)
}

function settleRoomOpen(id: RoomId): void {
  document.body.classList.remove('is-tweening')
  document.body.classList.add('room-open')
  setInert([main()], true)
  setInert([header(), shellEl()], false)
  const f = getFloor(id)
  document.title = roomTitle(f)
  focusTarget = sectionOf(id)?.querySelector<HTMLElement>('.room-title') ?? shellEl()
  focusEl(focusTarget)
  announce(`${floorName(f)}: ${f.label}`)
  enterRoom(id)
}

/* ───────── geometry ───────── */

interface Zoom {
  /** Final scale and world translation. */
  s: number
  x: number
  y: number
  /** Viewport centre of the area below the header. */
  vcx: number
  vcy: number
  /** World origin (untransformed) and door centre in world-local px. */
  wl: number
  wt: number
  lx: number
  ly: number
  door: DOMRect
}

/** Camera transform that centres the door in the area below the header, filling ~82 % of it. */
function zoomFor(door: HTMLElement): Zoom {
  const d = door.getBoundingClientRect()
  const w = worldEl().getBoundingClientRect()
  const top = header().getBoundingClientRect().height
  const vw = document.documentElement.clientWidth
  const ch = window.innerHeight - top
  const s = Math.max(1, Math.min((ch * 0.82) / d.height, (vw * 0.9) / d.width))
  const lx = d.left + d.width / 2 - w.left
  const ly = d.top + d.height / 2 - w.top
  const vcx = vw / 2
  const vcy = top + ch / 2
  return { s, x: vcx - w.left - lx * s, y: vcy - w.top - ly * s, vcx, vcy, wl: w.left, wt: w.top, lx, ly, door: d }
}

const px = (n: number): string => `${n}px`

/**
 * Draw the doorway layer as the tower door at final zoom: same border, rounded top, seam,
 * stripes, unit number, the bay's dashed guides and the floor slab lines.
 */
function placeDoorway(id: RoomId, m: Zoom, open: boolean): void {
  // Unhide (transparent) BEFORE GSAP touches the children: for display:none targets GSAP
  // temporarily re-parents them to <html> to read transforms, which resets mobile scroll.
  gsap.set(doorway(), { autoAlpha: 0 })
  doorway().hidden = false
  const f = frame()
  const d = m.door
  const s = m.s
  const w = d.width * s
  const h = d.height * s
  gsap.set(f, { width: w, height: h, left: m.vcx - w / 2, top: m.vcy - h / 2, x: 0, y: 0, scale: open ? 3.4 : 1, transformOrigin: '50% 50%' })
  f.classList.toggle('is-walking', open)
  f.style.setProperty('--line', px(1.5 * s))
  f.style.setProperty('--seam', px(1 * s))
  f.style.setProperty('--radius', px(2 * s))

  const link = floorLink(id)
  const bay = link?.querySelector<HTMLElement>('.bay')?.getBoundingClientRect()
  if (bay) {
    f.style.setProperty('--bay-l', px((bay.left - d.left) * s))
    f.style.setProperty('--bay-w', px(bay.width * s))
    f.style.setProperty('--bay-t', px((bay.top - d.top) * s))
  }
  const unitSrc = link?.querySelector<HTMLElement>('.bay__unit')
  const unit = $('.doorway__unit')
  unit.textContent = unitSrc?.textContent ?? ''
  const ur = unitSrc?.getBoundingClientRect()
  if (unitSrc && ur && ur.width > 0) {
    // Children are laid out from the frame's padding box, i.e. inside the --line border.
    gsap.set(unit, {
      left: (ur.left + ur.width / 2 - d.left) * s - 1.5 * s,
      top: (ur.top - d.top) * s - 1.5 * s,
      fontSize: parseFloat(getComputedStyle(unitSrc).fontSize) * s,
      clearProps: 'opacity,visibility', // leave opacity to CSS (.is-walking fades it)
    })
  } else {
    gsap.set(unit, { autoAlpha: 0 })
  }

  const [l, r] = leaves()
  gsap.set(l, { rotationY: open ? 105 : 0, transformOrigin: '0% 50%', autoAlpha: 1 })
  gsap.set(r, { rotationY: open ? -105 : 0, transformOrigin: '100% 50%', autoAlpha: 1 })
  gsap.set('.doorway__spill', { opacity: 0 })
}

/** Keep the doorway frame glued to the (zooming) world door so the crossfade has no seam. */
function syncDoorway(world: HTMLElement, m: Zoom): void {
  const X = Number(gsap.getProperty(world, 'x'))
  const Y = Number(gsap.getProperty(world, 'y'))
  const S = Number(gsap.getProperty(world, 'scaleX'))
  gsap.set(frame(), {
    x: m.wl + X + m.lx * S - m.vcx,
    y: m.wt + Y + m.ly * S - m.vcy,
    scale: S / m.s,
  })
}

function resetDoorway(): void {
  // Clear props while still rendered (see placeDoorway), then hide.
  settle(doorway(), frame(), leaves(), $('.doorway__spill'), $('.doorway__unit'))
  doorway().hidden = true
}

function revealIn(tl: gsap.core.Timeline, targets: HTMLElement[], at: number): void {
  if (!targets.length) return
  tl.to(
    targets,
    {
      autoAlpha: 1,
      y: 0,
      duration: 0.28,
      ease: 'power2.out',
      stagger: Math.min(0.05, 0.16 / targets.length),
    },
    at,
  )
}

const zoomDuration = (): number => (conditions.mobile ? 0.55 : 0.9)

/* ───────── building → room ───────── */

export function openRoom(id: RoomId, opts: { deepLink?: boolean } = {}): Promise<void> {
  const world = worldEl()
  const shell = shellEl()
  const door = doorOf(id)
  const sec = mount(id)
  const reveal = revealTargets(sec)
  const reduced = conditions.reduced
  begin()
  shell.hidden = false
  const tl = gsap.timeline({ paused: true })

  if (reduced || !door) {
    gsap.set(shell, { autoAlpha: 0 })
    tl.to(world, { autoAlpha: 0, duration: 0.1, ease: 'none' })
    tl.to(shell, { autoAlpha: 1, duration: 0.1, ease: 'none' })
  } else {
    const m = zoomFor(door)
    const zoom = zoomDuration()
    const leaf = 0.45
    const [l, r] = leaves()
    placeDoorway(id, m, false)
    gsap.set(shell, { autoAlpha: 0, scale: 0.9, transformOrigin: '50% 50%' })
    gsap.set(reveal, { autoAlpha: 0, y: 14 })

    let tOpen: number
    if (opts.deepLink) {
      gsap.set(world, { autoAlpha: 0 })
      gsap.set(doorway(), { autoAlpha: 1 })
      tOpen = 0.15
    } else {
      gsap.set(doorway(), { autoAlpha: 0 })
      gsap.set(world, { transformOrigin: '0 0' })
      tl.to(door, { scale: 1.08, duration: 0.1, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 0)
      tl.to(
        world,
        { x: m.x, y: m.y, scale: m.s, duration: zoom, ease: 'power3.inOut', force3D: false, onUpdate: () => syncDoorway(world, m) },
        0.1,
      )
      // Crisp doorway (glued to the zooming door) fades in long before the raster gets soft.
      tl.to(doorway(), { autoAlpha: 1, duration: zoom * 0.25, ease: 'none' }, 0.1 + zoom * 0.55)
      tOpen = 0.1 + zoom
      // The doorway now covers everything: hide the world and drop its scale immediately.
      tl.set(world, { autoAlpha: 0 }, tOpen)
      tl.set([world, door], { clearProps: 'transform,transformOrigin' }, tOpen)
      tl.set(frame(), { x: 0, y: 0, scale: 1 }, tOpen)
    }
    // The room is visible THROUGH the opening while the leaves swing in.
    tl.set(shell, { autoAlpha: 1 }, tOpen + 0.05)
    revealIn(tl, reveal, tOpen + 0.1)
    tl.to(l, { rotationY: 105, duration: leaf, ease: 'power2.inOut' }, tOpen)
    tl.to(r, { rotationY: -105, duration: leaf, ease: 'power2.inOut' }, tOpen)
    tl.fromTo('.doorway__spill', { opacity: 0 }, { opacity: 0.6, duration: leaf * 0.4, ease: 'power1.out' }, tOpen)
    tl.to('.doorway__spill', { opacity: 0, duration: 0.25, ease: 'power1.in' }, tOpen + leaf * 0.4)
    // Walk in: the wall rushes past, the room settles to full size.
    const tWalk = tOpen + leaf * 0.55
    // Guides, slabs and unit number would smear into bands at 3.4×: drop them first.
    tl.call(() => frame().classList.add('is-walking'), [], tWalk)
    tl.to(frame(), { scale: 3.4, duration: 0.35, ease: 'power3.in' }, tWalk)
    tl.to(doorway(), { autoAlpha: 0, duration: 0.18, ease: 'power1.in' }, tWalk + 0.12)
    tl.set([l, r], { autoAlpha: 0 }, tWalk + 0.2)
    tl.to(shell, { scale: 1, duration: 0.45, ease: 'power2.out' }, tWalk)
  }

  return run(tl, () => {
    settle(world, door, shell, reveal)
    gsap.set(world, { visibility: 'hidden' })
    resetDoorway()
    settleRoomOpen(id)
  })
}

/* ───────── room → building (mirror of the entry) ───────── */

export function closeRoom(id: RoomId): Promise<void> {
  const world = worldEl()
  const shell = shellEl()
  const link = floorLink(id)
  const door = doorOf(id)
  const reduced = conditions.reduced
  leaveRoom(id)
  begin()
  // Re-measure after any resize: bring the floor into view first, world is untransformed.
  gsap.set(world, { clearProps: 'transform' })
  link?.scrollIntoView({ block: 'center', inline: 'nearest' })
  const tl = gsap.timeline({ paused: true })

  if (reduced || !door) {
    gsap.set(world, { autoAlpha: 0 })
    tl.to(shell, { autoAlpha: 0, duration: 0.1, ease: 'none' })
    tl.to(world, { autoAlpha: 1, duration: 0.1, ease: 'none' })
  } else {
    const m = zoomFor(door)
    const zoom = zoomDuration() * 0.67
    const [l, r] = leaves()
    placeDoorway(id, m, true)
    gsap.set([l, r], { autoAlpha: 0 })
    gsap.set(doorway(), { autoAlpha: 0 })
    gsap.set(shell, { transformOrigin: '50% 50%' })
    tl.to(shell, { scale: 0.9, duration: 0.35, ease: 'power3.out' }, 0)
    tl.to(doorway(), { autoAlpha: 1, duration: 0.18, ease: 'power1.out' }, 0)
    tl.to(frame(), { scale: 1, duration: 0.35, ease: 'power3.out' }, 0)
    tl.call(() => frame().classList.remove('is-walking'), [], 0.2)
    tl.set([l, r], { autoAlpha: 1 }, 0.12)
    tl.to(l, { rotationY: 0, duration: 0.3, ease: 'power2.inOut' }, 0.3)
    tl.to(r, { rotationY: 0, duration: 0.3, ease: 'power2.inOut' }, 0.3)
    const tZoom = 0.62
    tl.set(world, { x: m.x, y: m.y, scale: m.s, transformOrigin: '0 0', autoAlpha: 1 }, tZoom)
    tl.set(shell, { autoAlpha: 0 }, tZoom)
    tl.to(
      world,
      { x: 0, y: 0, scale: 1, duration: zoom, ease: 'power3.inOut', force3D: false, onUpdate: () => syncDoorway(world, m) },
      tZoom,
    )
    tl.to(doorway(), { autoAlpha: 0, duration: zoom * 0.25, ease: 'none' }, tZoom + zoom * 0.2)
  }

  return run(tl, () => {
    unmount()
    settle(world, shell)
    shell.hidden = true
    resetDoorway()
    document.body.classList.remove('is-tweening', 'room-open')
    setInert([header(), main(), shellEl()], false)
    lockScroll(false)
    document.title = BASE_TITLE
    focusTarget = link
    focusEl(link)
    announce(ui.backInHall)
  })
}

/* ───────── room → room (elevator) ───────── */

export function rideElevator(from: RoomId, to: RoomId): Promise<void> {
  const stage = $('#room-stage')
  const shell = shellEl()
  const reveal = revealTargets(sectionOf(to))
  const reduced = conditions.reduced
  leaveRoom(from)
  begin()
  let swapped = false
  const swap = (): void => {
    if (swapped) return
    swapped = true
    unmount()
    mount(to)
    shell.scrollTop = 0
    // Hide reveal targets only once mounted (rendered): never GSAP a display:none subtree.
    if (!reduced) gsap.set(reveal, { autoAlpha: 0, y: 14 })
  }
  const tl = gsap.timeline({ paused: true })

  if (reduced) {
    tl.to(stage, { autoAlpha: 0, duration: 0.1, ease: 'none' })
    tl.call(swap)
    tl.to(stage, { autoAlpha: 1, duration: 0.1, ease: 'none' })
  } else {
    const el = $('#elevator')
    const [dl, dr] = $$('.elevator__door', el)
    const display = $('.elevator__display', el)
    const floorTxt = $('.elevator__floor', el)
    const path = ridePath(from, to)
    const up = getFloor(to).level > getFloor(from).level
    const arrow = up ? '▲' : '▼'
    const steps = path.length - 1
    const total = Math.min(1.3, Math.max(0.5, steps * 0.22))
    const per = total / steps
    // Trail of the last three floors, e.g. "02 ▲ 03 ▲ 04" (trailing arrow while moving).
    const show = (i: number): void => {
      const trail = path
        .slice(Math.max(0, i - 2), i + 1)
        .map((f) => f.code)
        .join(` ${arrow} `)
      floorTxt.textContent = i < steps ? `${trail} ${arrow}` : trail
    }
    show(0)
    el.hidden = false
    gsap.set(dl, { xPercent: -100 })
    gsap.set(dr, { xPercent: 100 })
    gsap.set(display, { autoAlpha: 0 })

    tl.to(dl, { xPercent: 0, duration: 0.4, ease: 'power2.inOut' }, 0)
    tl.to(dr, { xPercent: 0, duration: 0.4, ease: 'power2.inOut' }, 0)
    tl.to(display, { autoAlpha: 1, duration: 0.2, ease: 'none' }, 0.25)
    tl.call(swap, [], 0.4)
    for (let i = 1; i <= steps; i++) tl.call(show, [i], 0.4 + per * i)
    const tOpen = 0.55 + total
    // Display gone before the doors part, so it never floats over the room.
    tl.to(display, { autoAlpha: 0, duration: 0.12, ease: 'none' }, tOpen - 0.15)
    tl.to(dl, { xPercent: -100, duration: 0.45, ease: 'power2.inOut' }, tOpen)
    tl.to(dr, { xPercent: 100, duration: 0.45, ease: 'power2.inOut' }, tOpen)
    revealIn(tl, reveal, tOpen + 0.2)
  }

  return run(tl, () => {
    swap()
    const el = $('#elevator')
    settle(stage, reveal, $$('.elevator__door', el), $('.elevator__display', el))
    el.hidden = true
    settleRoomOpen(to)
  })
}

/** Close without animation (switching to Vista rápida, printing). */
export function closeInstant(id: RoomId): void {
  skip()
  leaveRoom(id)
  unmount()
  settle(worldEl(), shellEl())
  shellEl().hidden = true
  resetDoorway()
  document.body.classList.remove('is-tweening', 'room-open')
  setInert([header(), main(), shellEl()], false)
  lockScroll(false)
  document.title = BASE_TITLE
  focusTarget = null
}
