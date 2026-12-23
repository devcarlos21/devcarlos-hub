// Pure string helpers for room markup. No DOM access: runs in Node at build time.
import type { RoomId } from '../content'
import { floors } from '../content'

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/** Escapes text for use in HTML element content and quoted attribute values. */
export function esc(value: string | number): string {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch] ?? ch)
}

export function floorOf(id: RoomId) {
  const f = floors.find((x) => x.id === id)
  if (!f) throw new Error(`Unknown room: ${id}`)
  return f
}

/**
 * Screen text vs. plain print/CV text. Only one of the two is ever rendered
 * (display:none on the other), so text extraction and screen readers see one.
 */
export function swap(screen: string, print: string): string {
  if (screen === print) return esc(screen)
  return `<span class="screen-only">${esc(screen)}</span><span class="print-only">${esc(print)}</span>`
}

/** Contract wrapper: <section class="room-content" …> with the inner room body. */
export function section(id: RoomId, body: string): string {
  return `<section class="room-content" id="room-${esc(id)}" data-room="${esc(id)}" aria-labelledby="h-${esc(id)}">
<div class="rm rm--${esc(id)}">
${body}
</div>
</section>`
}

/** Floor plate (screen-only flavour) — code, label and unit. */
export function plate(id: RoomId, label?: string, unit?: string): string {
  const f = floorOf(id)
  return `<p class="rm-plate screen-only" data-reveal><span class="rm-plate__code">${esc(f.code)}</span><span class="rm-plate__rule" aria-hidden="true"></span><span class="rm-plate__label">${esc(label ?? f.label)}</span><span class="rm-plate__unit">${esc(unit ?? f.unit)}</span></p>`
}

/** Contract heading. `printTitle` replaces the on-screen wording in the printed CV. */
export function title(id: RoomId, text: string, printTitle = text): string {
  return `<h2 class="room-title" id="h-${esc(id)}" tabindex="-1" data-reveal>${swap(text, printTitle)}</h2>`
}

/** Floor plate + heading + optional lede. */
export function roomHead(id: RoomId, text: string, opts: { lede?: string; printTitle?: string; printLede?: boolean } = {}): string {
  const ledeCls = opts.printLede ? 'rm-lede' : 'rm-lede screen-only'
  return `<header class="rm-head">
  ${plate(id)}
  ${title(id, text, opts.printTitle)}
  ${opts.lede ? `<p class="${ledeCls}" data-reveal>${esc(opts.lede)}</p>` : ''}
</header>`
}

export function chips(items: readonly string[], label?: string): string {
  return `<ul class="rm-chips"${label ? ` aria-label="${esc(label)}"` : ''}>${items
    .map((s) => `<li class="rm-chip">${esc(s)}</li>`)
    .join('')}</ul>`
}

/** Two-digit index: 1 → "01". */
export const pad2 = (n: number): string => String(n).padStart(2, '0')
