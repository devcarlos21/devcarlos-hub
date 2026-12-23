// Intro "Control horario SS1": a quick rally start-board flash ("SS1 · LA TORRE", "¡VÁMONOS!"),
// a livery sweep that reveals the grid, and the tower drawn bottom-up. ≤ 1.2 s, once per session,
// skippable by tap / any key, never on deep links or with reduced motion.
// Non-blocking: nothing is made inert, the hero is readable as soon as the sweep passes.
// Deliberately nothing like F1 start lights: a single board, no lamps, no countdown.
import { gsap } from 'gsap'
import { settle } from './a11y'
import { conditions } from './prefs'
import { levelsBottomUp } from './tower'
import { $, readStore, writeStore } from './util'

const SEEN_KEY = 'torre:intro'

export function shouldPlayIntro(deepLink: boolean): boolean {
  return !deepLink && !conditions.reduced && readStore('session', SEEN_KEY) !== '1'
}

export function playIntro(): Promise<void> {
  writeStore('session', SEEN_KEY, '1')
  const intro = $('#intro')
  const board = $('.intro__board', intro)
  const go = $('.intro__go', intro)
  const sweep = $('.intro__sweep', intro)
  const skipHint = $('.intro__skip', intro)
  const levels = levelsBottomUp()
  const roof = $('.roof')
  const street = $('.street')

  intro.hidden = false
  gsap.set([...levels, roof], { autoAlpha: 0, y: 14 })
  gsap.set(street, { autoAlpha: 0 })
  gsap.set(go, { autoAlpha: 0, scale: 0.9 })
  gsap.set(sweep, { xPercent: -110, skewX: -12 })

  const tl = gsap.timeline({ paused: true })
  tl.from(board, { autoAlpha: 0, y: 16, duration: 0.15, ease: 'power2.out' }, 0)
  tl.from(skipHint, { autoAlpha: 0, duration: 0.2 }, 0.05)
  tl.to(go, { autoAlpha: 1, scale: 1, duration: 0.15, ease: 'back.out(2)' }, 0.12)
  const tSweep = 0.35
  const sweepDur = 0.5
  tl.to(sweep, { xPercent: 110, duration: sweepDur, ease: 'power2.inOut' }, tSweep)
  // While the livery panel covers the screen, drop the ink backdrop to reveal the grid.
  const tCover = tSweep + sweepDur * 0.47
  tl.set(intro, { backgroundColor: 'transparent' }, tCover)
  tl.set([board, skipHint], { autoAlpha: 0 }, tCover)
  const tDraw = tCover + 0.02
  tl.to(street, { autoAlpha: 1, duration: 0.2 }, tDraw)
  tl.to(levels, { autoAlpha: 1, y: 0, duration: 0.22, ease: 'power2.out', stagger: 0.025 }, tDraw)
  tl.to(roof, { autoAlpha: 1, y: 0, duration: 0.22, ease: 'power2.out' }, tDraw + levels.length * 0.025)

  return new Promise((resolve) => {
    let done = false
    const finish = (): void => {
      if (done) return
      done = true
      window.removeEventListener('pointerdown', onSkip, true)
      window.removeEventListener('keydown', onSkip, true)
      tl.progress(1, false)
      tl.kill()
      // Clear props while rendered (GSAP re-parents display:none targets), then hide.
      settle(levels, roof, street, board, go, sweep, skipHint)
      gsap.set(intro, { clearProps: 'backgroundColor' })
      intro.hidden = true
      resolve()
    }
    const onSkip = (e: Event): void => {
      if (e instanceof KeyboardEvent && ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return
      if (e instanceof KeyboardEvent) e.preventDefault()
      finish()
    }
    window.addEventListener('pointerdown', onSkip, true)
    window.addEventListener('keydown', onSkip, true)
    tl.eventCallback('onComplete', finish)
    tl.play(0)
  })
}
