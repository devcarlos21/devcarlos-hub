# La Torre — design notes

The design spec behind the template: the concept, the rules the illustration follows, the motion
timings and the accessibility contract. Read it before changing the tower, a room or a transition.

## Concept

The home page is an **illustrated building** (HTML/CSS/SVG, no raster images) on a blueprint grid
with a city skyline behind it. Every floor is an apartment, and every apartment is a section of the
portfolio. Bottom to top:

`B1 Pits / Garage (interests)` · `PB Lobby / Profile` · `01 Experience` · `02 Projects` ·
`03 Infra & Security` · `04 Stack` · `05 Education` · `PH Contact`.

Click a floor and the camera **zooms into that apartment's door** (blue, two white vertical
stripes), the leaves swing open in 3D, you "walk" in and the room fills the screen. Between rooms
you ride the **elevator** (doors close, the floor display counts, doors open). Leaving plays the
zoom in reverse.

## Rules

1. All facts and copy live in `src/content.ts`; interface wording lives in `src/engine/copy.ts`,
   `src/rooms/copy.ts` and `src/rooms/runtime-copy.ts`. Renderers never hard-code content.
2. Colors come from the tokens in `src/styles/tokens.css` (light and dark sets). The `--lamp`
   accent covers < 2 % of the surface and is never used for text or buttons.
3. Professional first: at most one racing nod per screen; the rest is plain engineering language.
4. No logos or registered trademarks in the illustrations.

## Frontend architecture

- Vite 6 + strict TypeScript + GSAP 3.12. No UI framework.
- **Content first / progressive enhancement**: every room is rendered to static HTML at build
  time (a Vite plugin calls `renderAllRooms()` from `src/rooms/index.ts`). Without JavaScript the
  page is a readable linear document (the same as the quick view).
- Hash routes: `#/proyectos`. A deep link opens the room directly (no long zoom). The browser back
  button works. An unknown hash returns to the lobby with a notice.
- **Quick view** (`body.mode-quick`): all rooms stacked, no tower. Always reachable from the header.
- **CV (PDF)**: prints the quick view with `print.css` as a clean one-column CV.
- Engine ↔ rooms contract: `src/rooms/types.ts`.

## Tokens and type

- Google Fonts: `Archivo` (axes `wdth 62..125`, `wght 100..900`) and `JetBrains Mono` 400/600.
  - Headlines: Archivo `wght 800`, `font-stretch 118%`. Labels and plates: `wght 600`,
    `font-stretch 75%`, uppercase, `letter-spacing .08em`. Mono with `tabular-nums` for numbers.
- 2px radius; 1.5px `--ink` borders; no blurred shadows; `4px 4px 0 var(--ink)` lift only on
  active cards.
- Dark mode follows `prefers-color-scheme`: the same blueprint at night. Only the tokens change;
  components never branch on the theme.

## Tower (illustration)

- Centred tower, 4 windows per floor (2 per side) and a **central bay** with the apartment door.
  Each floor has an outside plate drawn like a blueprint dimension: `02 ─── PROJECTS` and the unit
  number (202).
- Penthouse set back with a railing; the roof has a water tank and a mast whose `--lamp` light
  blinks softly. B1 is drawn in section below the street, with a ramp and a `B1 · PITS` sign.
- Street and skyline in `--grid-major` (subtle mouse parallax, desktop only).
- Details (only these): a **cat** in the window of 04, a spinning **record** in 05, **rack LEDs**
  in 03, a parked **4x4**, and a blue **GT3 #42** that drives down the street every ~18 s.
- Floor hover/focus: windows tint to `--race-100`, the plate slides out and its dashed line turns
  solid, the door stripes glow, the other floors drop to 0.9 opacity. `:focus-visible` is a 2px
  `--race` outline with a 3px offset. Every floor is a real `<a href="#/{id}">`.

## Motion

- **Intro** (first visit per session via `sessionStorage`; skippable with a click or key; never on
  a deep link or with reduced motion): a rally start board `SS1 · LA TORRE` counts 5→1, then a
  livery sweep reveals the grid and the tower draws itself bottom to top. ≈3.6 s.
- **Enter**: door pulse → camera zoom (`power3.inOut`, ~0.9 s) → leaves `rotateY ∓105°` with
  `perspective: 1200px` and a light spill → walk in (push + fade) → room scales .94→1 → stagger of
  `[data-reveal]`. **≤ ~1.8 s total, interruptible** (click or Esc jumps to the end).
- Anti-blur: the world is never left scaled; when the door fills the viewport the engine
  crossfades to a "doorway" layer; `will-change` only while tweening; no `filter: blur` on mobile.
- **Leave** ("Al pasillo", Esc, back): reverse, ~1.2 s.
- **Elevator**: doors close (0.4 s) → mono display `02 ▲ 03 ▲ 04` (0.22 s per floor, min 0.5,
  max 1.3) → doors open (0.45 s).
- `gsap.matchMedia()`: the `reduce` branch uses 200 ms crossfades, no intro, no animated details,
  and count-ups show their final value. The header "Animaciones" toggle overrides the OS setting
  (stored in `localStorage`).

## Accessibility

- With a room open, the tower and everything else are `inert`; focus moves to `.room-title` when
  the transition **ends**; Esc closes; on close, focus returns to the floor you came from; an
  `aria-live="polite"` region announces "Piso 02: Proyectos". Each room sets its own `<title>`.
- AA contrast in both themes, full keyboard navigation, nothing flashes more than 3 times per
  second, no audio.

## Rooms

- **PB Profile / Lobby**: headline, sub and availability; a building **directory** that navigates;
  stats as an arrivals board with count-ups.
- **01 Experience**: a rally stage — an SVG route that draws itself; each role is a time control
  `TC1`, `TC2` (period, context, stack chips); achievements are splits `S1…S6` in a mono table.
- **02 Projects**: three garage bays; a roller shutter rises on hover/click/focus; a pit board shows
  the headline metric; the stack sits below.
- **03 Infra & Security**: an animated network diagram (`infraPipeline`) where packets flow and
  one in four is rejected at the edge; hardening cards below.
- **04 Stack**: a "setup sheet": `coreStack` highlighted, then the `skills` groups, then
  `alsoWorked` with notes. No percentage bars.
- **05 Education**: laminated credential cards (monogram from your initials, degree, school,
  period, note), then courses and languages.
- **PH Contact**: email with a copy button, LinkedIn, GitHub, location and a live local clock; a
  contact **form** backed by the Worker (`docs/backend.md`), with Turnstile and a honeypot.
- **B1 Pits / Garage**: a GT3 and a 4x4 in side view (hover spins the wheels / lights the bar) and
  a pegboard with the `hobbies` cards.

## Mobile (< 768px)

The tower fits in `100svh − header` at 92vw, floors are ≥ 48px touch targets, plates sit inside the
floor. In a room: a fixed `◂ Pasillo` bar with the current floor and an "Elevador" button that opens
a bottom sheet. Zoom 0.55 s, doors 0.45 s.
