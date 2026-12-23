// La Torre — engine entry. Static HTML (tower + all rooms) is already in the page; this
// module upgrades it: tower mode, routing, transitions, intro, quick view and print.
import './styles/tokens.css'
import './styles/base.css'
import './styles/tower.css'
import './styles/transitions.css'
import './styles/print.css'
// rooms.css is imported by src/rooms/browser.ts (via engine/shell.ts).

import type { RoomId } from './content'
import { focusEl, initA11y } from './engine/a11y'
import { BASE_TITLE, getFloor, roomTitle } from './engine/floors'
import { playIntro, shouldPlayIntro } from './engine/intro'
import { conditions, initPrefs, onConditions, setMotion } from './engine/prefs'
import { currentView, goToHall, hold, initRouter, parse, reconcile, release, resetView, type Target } from './engine/router'
import { enterRoom, initShell, isSheetOpen, leaveAll, leaveRoom, mount, mountedRoom, reenterAll, sectionOf, setSheet, unmount } from './engine/shell'
import { initTower } from './engine/tower'
import { closeInstant, isBusy, refocus, skip } from './engine/transitions'
import { $, readStore, writeStore } from './engine/util'

const VIEW_KEY = 'torre:view'
const body = document.body
const isQuick = (): boolean => body.classList.contains('mode-quick')

/* ───────── Vista rápida ───────── */

let quickObserver: IntersectionObserver | null = null

function watchQuickSections(on: boolean): void {
  quickObserver?.disconnect()
  quickObserver = null
  if (!on) return
  // Rooms stay interactive in quick view (copy email, form, live clock…): enhanced lazily,
  // entered while near the viewport and left when scrolled away (stops their loops).
  quickObserver = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const id = (e.target as HTMLElement).dataset.room as RoomId | undefined
        if (!id) continue
        if (e.isIntersecting) enterRoom(id)
        else leaveRoom(id)
      }
    },
    { rootMargin: '200px 0px' },
  )
  document.querySelectorAll('#rooms > .room-content').forEach((s) => quickObserver!.observe(s))
}

function scrollToRoom(id: RoomId): void {
  const sec = sectionOf(id)
  if (!sec) return
  sec.scrollIntoView({ behavior: conditions.reduced ? 'auto' : 'smooth', block: 'start' })
  focusEl(sec.querySelector<HTMLElement>('.room-title') ?? sec)
  document.title = roomTitle(getFloor(id))
}

function onQuickRoute(t: Target): void {
  if (t.kind === 'room') scrollToRoom(t.id)
  else if (t.kind === 'building' || t.kind === 'invalid') {
    window.scrollTo({ top: 0, behavior: conditions.reduced ? 'auto' : 'smooth' })
    document.title = BASE_TITLE
  }
}

function setQuick(on: boolean, opts: { initial?: boolean } = {}): void {
  if (!opts.initial && on === isQuick()) return
  if (isBusy()) skip()
  const openRoom = currentView() !== 'building' ? (currentView() as RoomId) : null
  if (on) {
    if (openRoom) closeInstant(openRoom)
    resetView()
    body.classList.add('mode-quick')
    if (!opts.initial) {
      history.replaceState({ torre: 0 }, '', location.pathname + location.search)
      if (openRoom) requestAnimationFrame(() => scrollToRoom(openRoom))
      else window.scrollTo(0, 0)
    }
  } else {
    leaveAll()
    body.classList.remove('mode-quick')
    resetView()
    if (!opts.initial) {
      history.replaceState({ torre: 0 }, '', location.pathname + location.search)
      window.scrollTo(0, 0)
    }
  }
  document.title = BASE_TITLE
  watchQuickSections(on)
  $('#btn-quick').setAttribute('aria-pressed', String(on))
  if (!opts.initial) writeStore('local', VIEW_KEY, on ? 'quick' : 'tower')
}

/* ───────── Header controls ───────── */

function syncMotionButton(): void {
  const btn = $('#btn-motion')
  btn.setAttribute('aria-pressed', String(!conditions.reduced))
  $('.hbtn__state', btn).textContent = conditions.reduced ? 'No' : 'Sí'
}

function initHeader(): void {
  ;($('#lnk-contact') as HTMLAnchorElement).href = '#/contacto'
  ;($('#brand') as HTMLAnchorElement).href = '#/'
  $('#btn-quick').addEventListener('click', () => setQuick(!isQuick()))
  $('#btn-motion').addEventListener('click', () => setMotion(conditions.reduced))
  $('#btn-print').addEventListener('click', () => window.print())
  syncMotionButton()
  let lastReduced = conditions.reduced
  onConditions(() => {
    syncMotionButton()
    if (!conditions.mobile && isSheetOpen()) setSheet(false)
    // Rooms read `reduced` in enter(): restart the ones on screen so loops start / stop now.
    if (conditions.reduced !== lastReduced) {
      lastReduced = conditions.reduced
      reenterAll()
    }
  })

  // Skip link: focus the main heading of whatever is showing, without touching the hash router.
  $('#skip-link').addEventListener('click', (e) => {
    e.preventDefault()
    const room = mountedRoom()
    const target = room
      ? sectionOf(room)?.querySelector<HTMLElement>('.room-title')
      : isQuick()
        ? $('#quick-title')
        : $('#hero-title')
    focusEl(target ?? $('#main'))
    target?.scrollIntoView({ block: 'start' })
  })

  // Same-hash clicks (e.g. "Contacto" twice in quick view) don't fire hashchange.
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#/"]')
    if (a && isQuick() && a.getAttribute('href') === location.hash) onQuickRoute(parse(location.hash))
  })
}

/* ───────── Global keys / interrupts / print ───────── */

function initGlobalInput(): void {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return
    if (isBusy()) {
      skip()
    } else if (isSheetOpen()) {
      setSheet(false)
    } else if (!isQuick() && currentView() !== 'building') {
      e.preventDefault()
      goToHall()
    }
  })
  // Click anywhere during a transition jumps to its end, without stealing focus to <body>.
  document.addEventListener('pointerdown', (e) => {
    if (!isBusy()) return
    e.preventDefault()
    skip()
    requestAnimationFrame(refocus)
  })

  // Printing prints the quick view (print.css); put a mounted room back in the flow meanwhile.
  let printedRoom: RoomId | null = null
  window.addEventListener('beforeprint', () => {
    printedRoom = mountedRoom()
    if (printedRoom) unmount()
  })
  window.addEventListener('afterprint', () => {
    if (printedRoom && currentView() === printedRoom) mount(printedRoom)
    printedRoom = null
  })
}

/* ───────── Boot ───────── */

async function boot(): Promise<void> {
  initPrefs()
  initA11y()
  initTower()
  initShell(goToHall)
  initHeader()
  initGlobalInput()

  const quick = readStore('local', VIEW_KEY) === 'quick'
  setQuick(quick, { initial: true })
  const deepLink = parse(location.hash).kind === 'room'
  initRouter({ isQuick, onQuickRoute, isDeepLinkStart: () => deepLink })

  const intro = !quick && shouldPlayIntro(deepLink) ? playIntro() : null
  if (intro) hold() // hash changes during the intro are applied once it ends
  else void reconcile()
  document.documentElement.classList.add('engine-ready')
  if (intro) {
    await intro
    void release()
  }
}

void boot()
