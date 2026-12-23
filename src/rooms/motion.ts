// Browser-side motion helpers shared by room enhancers.
// Nothing here touches the DOM at import time, so the module is safe to load in Node.

/**
 * Toggles CSS-driven loops for a room. All infinite / hover animations in rooms.css
 * are gated behind `[data-motion="on"]`, so reduced motion (or no JS) shows final states.
 */
export function setMotion(el: HTMLElement, on: boolean): void {
  el.dataset.motion = on ? 'on' : 'off'
}

/** Cancels a list of Web Animations, ignoring ones that already finished. */
export function cancelAll(anims: Animation[]): void {
  for (const a of anims.splice(0)) {
    try {
      a.cancel()
    } catch {
      /* already gone */
    }
  }
}

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3)

/**
 * Counts every `[data-count]` element under `root` from 0 to its value.
 * Returns a cancel function that snaps everything to its final text.
 */
export function countUp(root: HTMLElement, opts: { duration?: number; reduced: boolean }): () => void {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-count]'))
  const finalText = (n: HTMLElement): string => n.dataset.final ?? n.textContent ?? ''
  const render = (n: HTMLElement, v: number): void => {
    n.textContent = `${n.dataset.prefix ?? ''}${v}${n.dataset.suffix ?? ''}`
  }
  const snap = (): void => {
    for (const n of nodes) n.textContent = finalText(n)
  }

  if (opts.reduced || nodes.length === 0) {
    snap()
    return snap
  }

  for (const n of nodes) {
    if (n.dataset.final === undefined) n.dataset.final = n.textContent ?? ''
    render(n, 0)
  }

  const duration = opts.duration ?? 1100
  let raf = 0
  const start = performance.now()
  const tick = (now: number): void => {
    const t = Math.min(1, (now - start) / duration)
    for (const n of nodes) {
      const target = Number(n.dataset.count) || 0
      render(n, Math.round(target * easeOutCubic(t)))
    }
    if (t < 1) raf = requestAnimationFrame(tick)
    else snap()
  }
  raf = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(raf)
    snap()
  }
}

/** Animates SVG strokes (with pathLength="1") from hidden to fully drawn. */
export function drawStrokes(
  paths: Iterable<SVGGeometryElement>,
  opts: { duration?: number; delay?: number; reduced: boolean },
): Animation[] {
  const anims: Animation[] = []
  if (opts.reduced) return anims
  for (const p of paths) {
    if (typeof p.animate !== 'function') continue
    anims.push(
      p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: opts.duration ?? 1200,
        delay: opts.delay ?? 0,
        easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
        fill: 'backwards',
      }),
    )
  }
  return anims
}

/** Fades/pops elements in sequence (used for route markers). */
export function popIn(
  els: Iterable<Element>,
  opts: { delay?: number; step?: number; reduced: boolean },
): Animation[] {
  const anims: Animation[] = []
  if (opts.reduced) return anims
  let i = 0
  for (const el of els) {
    if (typeof (el as HTMLElement).animate !== 'function') continue
    anims.push(
      (el as HTMLElement).animate(
        [
          { opacity: 0, transform: 'scale(0.6)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        {
          duration: 320,
          delay: (opts.delay ?? 0) + i * (opts.step ?? 200),
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        },
      ),
    )
    i++
  }
  return anims
}
