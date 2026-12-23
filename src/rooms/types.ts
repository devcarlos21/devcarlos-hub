import type { RoomId } from '../content'

/**
 * Contract between the engine (tower, transitions, routing) and the rooms (content).
 *
 * - renderRoom() is PURE (no DOM / window access): it also runs in Node at build time
 *   inside the Vite plugin so all content ships as static, crawlable HTML.
 * - Markup returned for room `id` MUST be:
 *     <section class="room-content" id="room-{id}" data-room="{id}" aria-labelledby="h-{id}">
 *       ... <h2 class="room-title" id="h-{id}" tabindex="-1">…</h2> ...
 *     </section>
 *   Any element with [data-reveal] is staggered in by the engine after the room opens.
 * - enhanceRoom() runs in the browser once per room element (lazily, first time it opens).
 *   enter() is called each time the room becomes visible (after the door/elevator opens);
 *   leave() each time it is hidden. Both must respect reduced motion via `reduced`.
 */
export interface RoomEnhancer {
  enter(opts: { reduced: boolean }): void
  leave?(): void
}

export type RenderRoom = (id: RoomId) => string
export type EnhanceRoom = (id: RoomId, el: HTMLElement) => RoomEnhancer
