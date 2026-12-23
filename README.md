# La Torre — an illustrated-building portfolio template

[![CI](https://github.com/devcarlos21/devcarlos-hub/actions/workflows/ci.yml/badge.svg)](https://github.com/devcarlos21/devcarlos-hub/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-1452cc.svg)](LICENSE)

A developer portfolio drawn as a building. Every floor is a section of your work: click a door and
the camera zooms in, the door swings open and you walk into the room. An elevator takes you between
floors. It ships with light and dark themes, a printable CV, and an optional contact form that runs
on Cloudflare Workers.

**Vite 6 · TypeScript (strict) · GSAP 3.12 · no UI framework.** Every room is rendered to static
HTML at build time, so the page is complete and readable without JavaScript.

> All content in this repository is sample data (`Jane Doe`, `example.com`). Replace it with yours,
> as described in [Customize](#customize).

## Screenshots

| | Light | Dark |
| --- | --- | --- |
| **Building** | ![Building, light theme](docs/screenshots/home-light.jpg) | ![Building, dark theme](docs/screenshots/home-dark.jpg) |
| **Room (02 · Projects)** | ![Projects room, light theme](docs/screenshots/room-light.jpg) | ![Projects room, dark theme](docs/screenshots/room-dark.jpg) |
| **Mobile** | <img src="docs/screenshots/mobile-light.jpg" alt="Mobile, light theme" width="260"> | <img src="docs/screenshots/mobile-dark.jpg" alt="Mobile, dark theme" width="260"> |

The theme follows the visitor's system setting (`prefers-color-scheme`).

## Features

- **Eight floors, one per section:** profile, experience, projects, infrastructure & security,
  stack, education, contact, and a basement "garage" for your interests.
- **Cinematic but interruptible motion:** door zoom, 3D door leaves, an elevator with a floor
  counter, and a one-time intro. A click or `Esc` skips to the end of any transition.
- **Respects reduced motion:** `prefers-reduced-motion` (or the header "Animaciones" toggle) swaps
  every animation for 200 ms crossfades.
- **Accessible:** real links for every floor, focus management, `inert` background while a room is
  open, live-region announcements, keyboard navigation and colors chosen for AA contrast in both themes.
- **Light and dark themes** from a single set of design tokens.
- **Quick view and printable CV:** "Vista rápida" stacks every room on one page, and "CV (PDF)"
  prints it as a clean one-column CV.
- **Static-first:** works without JavaScript, deep links open rooms directly (`#/proyectos`), and
  the head includes Open Graph tags and JSON-LD.
- **Optional contact form:** a hardened Cloudflare Worker with Turnstile, a honeypot, rate limiting
  and email delivery through Cloudflare Email Routing. No API keys to leak. Covered by 79 tests.
- **Strict CSP in production:** no inline scripts or styles.

## Quick start

Requirements: a current Node.js LTS and [pnpm](https://pnpm.io) (the version is pinned in `packageManager`).

```bash
git clone https://github.com/devcarlos21/devcarlos-hub.git my-portfolio
cd my-portfolio
pnpm install
pnpm dev        # http://localhost:5173
```

| Script | What it does |
| --- | --- |
| `pnpm dev` | Dev server. Proxies `/api` to `http://localhost:8787` (`wrangler dev` in `worker/`). |
| `pnpm typecheck` | Type-checks the app (`tsconfig.json`) and `vite.config.ts` (`tsconfig.node.json`). |
| `pnpm build` | Type-check + production build to `dist/`. |
| `pnpm check` | Everything CI runs for the site: both type-checks and the build. |
| `pnpm preview` | Serves `dist/` locally. |

The Worker has its own scripts: `cd worker && pnpm install && pnpm check` (type-check + tests).

## Customize

Almost everything lives in **one file**. Edit these, in this order:

1. **`src/content.ts`**: your name, role, pitch, links, location, time zone, stats, experience,
   projects, infrastructure, skills, education, courses, languages and interests. Every room reads
   from here; renderers never hard-code content.
2. **Brand marks**: your name and initials in the header of `index.html` and `public/404.html`, and
   the initials in `public/favicon.svg`. The education cards build their monogram from
   `person.name` automatically.
3. **Social card**: edit `public/og.svg`, then export it to `public/og.png` at 1200×630
   (for example `rsvg-convert -w 1200 -h 630 public/og.svg -o public/og.png`, or open the SVG in a
   browser and take a screenshot at that size).
4. **Interface wording** (optional): headings and labels are in `src/rooms/copy.ts`, engine
   microcopy in `src/engine/copy.ts`, and form/toast messages in `src/rooms/runtime-copy.ts`.
5. **Colors** (optional): light and dark tokens are at the top of `src/styles/tokens.css`. Change
   the token values; components only read the variables.

A few details:

- **Floors** are defined in `floors` (`src/content.ts`). Each `id` maps to a renderer in
  `src/rooms/render/` and a room contract in `src/rooms/types.ts`.
- **Interests** (`hobbies`) pick their icon by `key`: `gt3`, `rally`, `4x4`, `games`, `cats`,
  `rock`, `movies` or `food`. To add one, add an icon to `ICONS` in `src/rooms/render/garage.ts`.
- **Clock in the contact room**: set `person.timezone` to an IANA zone (e.g. `Europe/Madrid`) and
  `person.timezoneLabel` to what you want shown next to it.
- **Language**: the interface copy is in Spanish. To translate it, edit the three copy files above
  and set `lang` in `index.html` and `og:locale` in `src/engine/markup.ts`.
- **Credit**: the footer says the site was made with this template. Keeping it is appreciated but
  not required by the license; it lives in `ui.credit` in `src/engine/copy.ts`.

## How it fits together

```
index.html                 skeleton + placeholders (<!--HEAD--> <!--WORLD--> <!--QUICK--> <!--ROOMS--> <!--FOOTER--> <!--CHROME-->)
vite.config.ts             plugin that fills the placeholders in Node (dev and build) via Vite's SSR loader
src/content.ts             all content and data
src/rooms/                 room renderers (pure) + browser enhancers. Contract: src/rooms/types.ts
src/engine/
  markup.ts                build-time HTML: head/meta/JSON-LD, hero, tower, quick cover, footer, chrome
  floors.ts  copy.ts       floor helpers, engine microcopy
  prefs.ts                 gsap.matchMedia(): reduced motion / mobile / fine pointer + "Animaciones" toggle
  tower.ts                 parallax, arrow-key floor navigation, lookups
  intro.ts                 start-board flash + livery sweep, once per session
  transitions.ts           door zoom → doorway layer → walk-in, exit, elevator; interruptible
  router.ts                hash routes, history depth, queued reconcile
  shell.ts                 room shell, elevator panel / bottom sheet, enhancer lifecycle
  a11y.ts                  live announcer, toast, inert, focus, transform cleanup
src/main.ts                boot: modes (tower / quick), header controls, Esc / click-to-skip, print
src/styles/
  tokens.css               design tokens, light and dark
  base.css tower.css transitions.css print.css   engine
  rooms.css                rooms
worker/                    Cloudflare Worker: static assets + /api/* (contact form, health, status)
docs/design.md             design spec: concept, illustration rules, motion timings, accessibility
docs/backend.md            contact API: architecture, threat model, deploy, Cloudflare setup
```

### Routes

| Hash | View |
| --- | --- |
| `''`, `#/` | building |
| `#/{id}` | room (`perfil`, `experiencia`, `proyectos`, `infra`, `stack`, `formacion`, `contacto`, `garage`) |
| `#room-{id}` | alias used by quick-view anchors; normalised to `#/{id}` in tower mode |
| anything else under `#/` | back to the building with a "this floor does not exist" notice |

A deep link opens the room with a short door opening, without the zoom or the intro. While a
transition runs, hash changes are queued and the router reconciles with the latest one at the end.

### Modes

- **Tower** (default with JS). The world is `inert` while a room is open. Focus moves to
  `.room-title` when the transition ends and returns to the originating floor on close.
- **Quick view** (`body.mode-quick`): the tower is hidden and the rooms are stacked with an index.
  The choice is remembered in `localStorage`. Without JS the page uses the same layout through
  `@media (scripting: none)`.
- **CV (PDF)**: `window.print()`. `print.css` always prints the quick view as a CV, always in the
  light palette, and shows external link URLs.

## Deploy

The site and the contact API ship together as **one Cloudflare Worker** (static assets + `/api/*`).
Static requests never invoke the Worker. The full guide, including secrets and the one-time
Cloudflare setup, is in [`docs/backend.md`](docs/backend.md). In short:

1. Replace the `REPLACE_*` placeholders in `worker/wrangler.toml` with your domain and inbox.
2. `cd worker && pnpm exec wrangler secret put TURNSTILE_SECRET_KEY`
3. `SITE_URL=https://your-domain VITE_TURNSTILE_SITE_KEY=... pnpm exec wrangler deploy`

Prefer a plain static host? `pnpm build` and upload `dist/` anywhere. The contact room then shows
only the email and links (the form appears only when a Turnstile site key is set).

Build-time variables for the frontend (shell, CI or a root `.env.production`):

| Variable | Required | Effect |
| --- | --- | --- |
| `SITE_URL` | recommended | Public origin, e.g. `https://example.com`. Adds `<link rel="canonical">`, `og:url`, absolute `og:image` / `twitter:image`, JSON-LD `url`, `dist/sitemap.xml` and a `Sitemap:` line in `robots.txt`. |
| `VITE_TURNSTILE_SITE_KEY` | for the form | Public Turnstile site key used by the contact room. |

### CSP constraints

`worker/config/_headers` forbids inline scripts, inline `style=""` and `<style>` in HTML, so
generated markup must use classes or data attributes. Setting styles from JS (GSAP, `el.style`) is
fine. The only external origins are Google Fonts and Cloudflare Turnstile.

## Contributing

Issues and pull requests are welcome. Before opening a PR:

1. Run `pnpm check` at the root and `pnpm check` in `worker/`.
2. Check the change in both themes and with reduced motion on.
3. Keep commits small and use [Conventional Commits](https://www.conventionalcommits.org/)
   (`feat:`, `fix:`, `docs:` …).

For design changes, read [`docs/design.md`](docs/design.md) first.

## License

[MIT](LICENSE) © devcarlos21. Template by [devcarlos21](https://github.com/devcarlos21).
