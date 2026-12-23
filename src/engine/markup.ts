// Build-time HTML for everything the engine owns (head meta, hero, tower, quick cover, chrome).
// PURE: no DOM / window. Runs in Node inside the Vite plugin (vite.config.ts).
// CSP: production forbids inline style="" attributes, so nothing here may emit them.
import { coreStack, education, person, type Floor, type RoomId } from '../content'
import { ui } from './copy'
import { BASE_TITLE, floorName, floorsByLevel, quickOrder } from './floors'

const esc = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const code2class = (code: string): string => code.toLowerCase().replace(/[^a-z0-9]/g, '')

/* ────────────────────────── Head ────────────────────────── */

export function renderHead(siteUrl?: string): string {
  const site = siteUrl?.replace(/\/+$/, '')
  const title = BASE_TITLE
  const desc = person.pitch
  const ogImage = site ? `${site}/og.png` : '/og.png'

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    alternateName: person.fullName,
    jobTitle: person.role,
    description: desc,
    email: `mailto:${person.email}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: person.location,
    },
    sameAs: [person.linkedin, person.github],
    knowsAbout: coreStack,
    alumniOf: education.map((e) => ({ '@type': 'CollegeOrUniversity', name: e.school })),
  }
  if (site) jsonLd.url = `${site}/`
  // `<` escaped so the data block can never close its own <script>.
  const ld = JSON.stringify(jsonLd).replace(/</g, '\\u003c')

  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    site ? `<link rel="canonical" href="${esc(site)}/">` : '',
    `<meta property="og:type" content="profile">`,
    `<meta property="og:locale" content="es_ES">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    site ? `<meta property="og:url" content="${esc(site)}/">` : '',
    `<meta property="og:image" content="${esc(ogImage)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(`Edificio ilustrado: portafolio de ${person.name}`)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`,
    `<meta name="twitter:image" content="${esc(ogImage)}">`,
    `<script type="application/ld+json">${ld}</script>`,
  ]
    .filter(Boolean)
    .join('\n    ')
}

/* ────────────────────────── SVG details ────────────────────────── */

const catSvg = `<svg class="cat" viewBox="0 0 40 40" focusable="false" aria-hidden="true">
  <path class="cat__tail" d="M27 37c7 0 9-6 6-10"/>
  <path class="cat__body" d="M11 39c0-10 4-16 9-16s9 6 9 16z"/>
  <g class="cat__head">
    <path class="cat__ear cat__ear--l" d="M14 16l1-9 5 5z"/>
    <path class="cat__ear cat__ear--r" d="M26 16l-1-9-5 5z"/>
    <circle class="cat__face" cx="20" cy="18" r="7"/>
    <g class="cat__eyes"><circle cx="17.4" cy="18" r="1.3"/><circle cx="22.6" cy="18" r="1.3"/></g>
  </g>
</svg>`

const vinylSvg = `<svg class="vinyl" viewBox="0 0 40 40" focusable="false" aria-hidden="true">
  <rect class="vinyl__plinth" x="3" y="31" width="34" height="5" rx="1"/>
  <g class="vinyl__disc">
    <circle class="vinyl__record" cx="20" cy="18" r="12"/>
    <circle class="vinyl__groove" cx="20" cy="18" r="9"/>
    <circle class="vinyl__groove" cx="20" cy="18" r="6.5"/>
    <circle class="vinyl__label" cx="20" cy="18" r="3.6"/>
    <rect class="vinyl__mark" x="19.4" y="14.6" width="1.2" height="2.2"/>
    <circle class="vinyl__spindle" cx="20" cy="18" r="0.9"/>
  </g>
  <path class="vinyl__arm" d="M35 8v8l-6 6"/>
</svg>`

const rackSvg = `<svg class="rack" viewBox="0 0 40 40" focusable="false" aria-hidden="true">
  <rect class="rack__frame" x="7" y="5" width="26" height="32" rx="1"/>
  ${[0, 1, 2, 3]
    .map(
      (i) => `<rect class="rack__unit" x="10" y="${8 + i * 7}" width="20" height="5"/>
  <circle class="rack__led rack__led--${i % 3}" cx="25" cy="${10.5 + i * 7}" r="1.1"/>
  <circle class="rack__led rack__led--${(i + 1) % 3}" cx="28" cy="${10.5 + i * 7}" r="1.1"/>`,
    )
    .join('\n  ')}
</svg>`

const fourByFourSvg = `<svg class="truck" viewBox="0 0 132 72" focusable="false" aria-hidden="true">
  <rect class="truck__lightbar" x="40" y="4" width="46" height="5" rx="1"/>
  <g class="truck__lamps"><rect x="44" y="5.5" width="5" height="2"/><rect x="53" y="5.5" width="5" height="2"/><rect x="68" y="5.5" width="5" height="2"/><rect x="77" y="5.5" width="5" height="2"/></g>
  <path class="truck__body" d="M10 50V30l8-2 12-16h62l10 16h16l4 6v16z"/>
  <path class="truck__glass" d="M34 16h22v12H26zM60 16h28l7 12H60z"/>
  <rect class="truck__spare" x="2" y="30" width="9" height="18" rx="2"/>
  <line class="truck__sill" x1="16" y1="42" x2="116" y2="42"/>
  <g class="truck__wheel truck__wheel--r"><circle class="truck__tire" cx="32" cy="54" r="14"/><circle class="truck__tread" cx="32" cy="54" r="11.5"/><circle class="truck__rim" cx="32" cy="54" r="5.5"/></g>
  <g class="truck__wheel truck__wheel--f"><circle class="truck__tire" cx="100" cy="54" r="14"/><circle class="truck__tread" cx="100" cy="54" r="11.5"/><circle class="truck__rim" cx="100" cy="54" r="5.5"/></g>
</svg>`

const gt3Svg = `<svg class="gt3" viewBox="0 0 176 50" focusable="false" aria-hidden="true">
  <path class="gt3__wing" d="M4 12h22v4H12l-2 12H6z"/>
  <path class="gt3__body" d="M6 38V26l14-4 34-2 22-12h34l26 12 28 6 8 6v6z"/>
  <path class="gt3__glass" d="M80 11h28l18 10H72z"/>
  <path class="gt3__stripe" d="M8 31h160"/>
  <path class="gt3__stripe" d="M8 35h160"/>
  <circle class="gt3__roundel" cx="96" cy="29" r="8.5"/>
  <text class="gt3__num" x="96" y="32.6" text-anchor="middle">42</text>
  <g class="gt3__wheel"><circle class="gt3__tire" cx="40" cy="40" r="9.5"/><circle class="gt3__rim" cx="40" cy="40" r="4.5"/></g>
  <g class="gt3__wheel"><circle class="gt3__tire" cx="142" cy="40" r="9.5"/><circle class="gt3__rim" cx="142" cy="40" r="4.5"/></g>
</svg>`

const tankSvg = `<svg class="roof__tank" viewBox="0 0 48 44" focusable="false" aria-hidden="true">
  <path class="tank__stand" d="M8 44V34h32v10M14 34v10M34 34v10"/>
  <path class="tank__drum" d="M10 34V10c0-4 6-6 14-6s14 2 14 6v24z"/>
  <path class="tank__band" d="M10 16h28M10 26h28"/>
  <rect class="tank__lid" x="19" y="1" width="10" height="4" rx="1"/>
</svg>`

const mastSvg = `<svg class="roof__mast" viewBox="0 0 24 64" focusable="false" aria-hidden="true">
  <path class="mast__pole" d="M12 64V10M6 64l6-22 6 22M8 50h8"/>
  <circle class="mast__halo" cx="12" cy="7" r="6"/>
  <circle class="mast__lamp" cx="12" cy="7" r="3"/>
</svg>`

const rampSvg = `<svg class="ramp" viewBox="0 0 160 90" preserveAspectRatio="none" focusable="false" aria-hidden="true">
  <path class="ramp__cut" d="M40 0h120v90z"/>
  <path class="ramp__edge" d="M40 0l120 90"/>
</svg>`

function skyline(variant: 'far' | 'near'): string {
  // Deterministic silhouettes so build output is stable.
  const far = [
    [0, 140], [60, 90], [110, 170], [170, 120], [240, 200], [300, 110], [350, 150], [430, 80],
    [480, 190], [560, 130], [620, 210], [690, 100], [740, 160], [820, 120], [880, 230], [950, 140],
    [1010, 180], [1080, 110], [1130, 160],
  ]
  const near = [
    [0, 80], [80, 120], [150, 60], [210, 140], [300, 90], [380, 70], [460, 130], [560, 60],
    [640, 110], [720, 150], [810, 70], [880, 120], [970, 90], [1060, 140], [1130, 70],
  ]
  const rows = variant === 'far' ? far : near
  const H = 260
  const bars = rows
    .map(([x, h], i) => {
      const next = rows[i + 1]?.[0] ?? 1200
      const w = next - x - (variant === 'far' ? 6 : 10)
      return `<rect x="${x}" y="${H - h}" width="${w}" height="${h}"/>`
    })
    .join('')
  const antennas =
    variant === 'far'
      ? '<path class="skyline__line" d="M262 60V30M650 50V22M905 30V6"/>'
      : '<path class="skyline__line" d="M330 170V150M840 190V168"/>'
  return `<svg class="skyline skyline--${variant}" viewBox="0 0 1200 ${H}" preserveAspectRatio="xMidYMax slice" focusable="false" aria-hidden="true"><g class="skyline__blocks">${bars}</g>${antennas}</svg>`
}

/* ────────────────────────── Tower ────────────────────────── */

const DETAILS: Partial<Record<RoomId, { kind: string; svg: string }>> = {
  infra: { kind: 'rack', svg: rackSvg },
  stack: { kind: 'cat', svg: catSvg },
  formacion: { kind: 'vinyl', svg: vinylSvg },
}

function renderFloor(f: Floor): string {
  const detail = DETAILS[f.id]
  const win = (i: number): string => {
    const d = i === 3 && detail ? detail : undefined
    return `<span class="win win--${i}${d ? ` win--detail win--${d.kind}` : ''}">${d ? d.svg : ''}</span>`
  }
  const bayUnit = /^\d+$/.test(f.unit) ? f.unit : f.code
  const plateUnit = f.unit !== f.code ? `<span class="plate__unit">${esc(/^\d+$/.test(f.unit) ? `Depto ${f.unit}` : f.unit)}</span>` : ''
  return `<li class="level level--${code2class(f.code)}" data-level="${f.level}">
          <a class="floor" href="#/${f.id}" data-floor="${f.id}" aria-label="${esc(`${floorName(f)}: ${f.label}. ${f.blurb}`)}">
            <span class="floor__facade" aria-hidden="true">
              ${win(0)}${win(1)}
              <span class="bay"><span class="bay__unit">${esc(bayUnit)}</span><span class="door" data-door><span class="door__leaf door__leaf--l"><span class="door__stripe"></span></span><span class="door__leaf door__leaf--r"><span class="door__stripe"></span></span></span></span>
              ${win(2)}${win(3)}
            </span>
            <span class="plate" aria-hidden="true"><span class="plate__row"><span class="plate__code">${esc(f.code)}</span><span class="plate__line"></span><span class="plate__label">${esc(f.label)}</span></span>${plateUnit}</span>
          </a>
        </li>`
}

export function renderWorld(): string {
  const above = floorsByLevel.filter((f) => f.level >= 0)
  const below = floorsByLevel.filter((f) => f.level < 0)
  return `<section class="world" id="world" aria-labelledby="hero-title">
      <div class="hero" id="hero">
        <p class="hero__kicker">${esc(person.role)} · ${esc(person.focus)}</p>
        <p class="hero__title" id="hero-title" role="heading" aria-level="1">${esc(person.headline)}</p>
        <p class="hero__sub">${esc(person.sub)}</p>
        <p class="hero__avail"><span class="hero__dot" aria-hidden="true"></span>${esc(person.availability)}</p>
        <p class="hero__hint">${esc(ui.hint)}</p>
      </div>
      <div class="scene-wrap">
        <div class="scene" id="scene">
          <div class="sky" aria-hidden="true">${skyline('far')}${skyline('near')}</div>
          <div class="tower" id="tower">
            <div class="roof" aria-hidden="true">${tankSvg}${mastSvg}</div>
            <nav class="tower__nav" aria-label="${esc(ui.towerLabel)}">
              <ol class="floors floors--above">
        ${above.map(renderFloor).join('\n        ')}
              </ol>
              <div class="street" aria-hidden="true">
                <div class="street__sign"><span class="street__sign-plate">B1 · PITS</span></div>
                ${rampSvg}
                <div class="street__parked">${fourByFourSvg}</div>
                <div class="street__lane"><div class="street__car">${gt3Svg}</div></div>
              </div>
              <ol class="floors floors--below">
        ${below.map(renderFloor).join('\n        ')}
              </ol>
            </nav>
          </div>
        </div>
      </div>
    </section>`
}

/* ────────────────────────── Quick view cover + index ────────────────────────── */

export function renderQuick(): string {
  return `<section class="quick" id="quick" aria-labelledby="quick-title">
      <header class="quick__cover">
        <h1 class="quick__name" id="quick-title">${esc(person.fullName)}</h1>
        <p class="quick__role">${esc(person.role)} · ${esc(person.focus)}</p>
        <p class="quick__pitch">${esc(person.pitch)}</p>
        <ul class="quick__contact">
          <li>${esc(person.location)}</li>
          <li><a href="mailto:${esc(person.email)}">${esc(person.email)}</a></li>
          <li><a href="${esc(person.linkedin)}" rel="me noopener">LinkedIn</a></li>
          <li><a href="${esc(person.github)}" rel="me noopener">GitHub</a></li>
        </ul>
      </header>
      <nav class="quick__index" aria-label="${esc(ui.quickIndex)}">
        <ol>
          ${quickOrder
            .map(
              (f) =>
                `<li><a href="#room-${f.id}"><span class="quick__code">${esc(f.code)}</span><span class="quick__label">${esc(f.label)}</span><span class="quick__blurb">${esc(f.blurb)}</span></a></li>`,
            )
            .join('\n          ')}
        </ol>
      </nav>
    </section>`
}

/* ────────────────────────── Chrome: shell, doorway, elevator, intro, live regions ────────────────────────── */

export function renderChrome(): string {
  const panel = [...floorsByLevel]
    .reverse()
    .map(
      (f) =>
        `<li><a class="elev-btn" href="#/${f.id}" data-elev="${f.id}"><span class="elev-btn__code">${esc(f.code)}</span><span class="elev-btn__label">${esc(f.label)}</span></a></li>`,
    )
    .join('\n            ')

  return `<div class="room-shell" id="room-shell" role="region" aria-label="Sala" hidden>
      <div class="room-bar">
        <button type="button" class="room-bar__back" id="room-back"><span class="room-bar__arrow" aria-hidden="true">◂</span> <span class="room-bar__back-long">${esc(ui.back)}</span><span class="room-bar__back-short">${esc(ui.backShort)}</span></button>
        <p class="room-bar__plate" id="room-plate"></p>
        <button type="button" class="room-bar__elev" id="room-elev-toggle" aria-expanded="false" aria-controls="elev-panel">${esc(ui.elevator)}</button>
      </div>
      <div class="room-shell__body">
        <div class="room-stage" id="room-stage"></div>
        <nav class="elev-panel" id="elev-panel" aria-labelledby="elev-panel-title">
          <p class="elev-panel__title" id="elev-panel-title">${esc(ui.elevator)}</p>
          <ol class="elev-panel__list">
            ${panel}
          </ol>
        </nav>
      </div>
    </div>
    <div class="sheet-scrim" id="sheet-scrim" hidden></div>

    <div class="doorway" id="doorway" aria-hidden="true" hidden>
      <div class="doorway__frame">
        <span class="doorway__ceiling"></span>
        <span class="doorway__unit"></span>
        <div class="doorway__spill"></div>
        <div class="doorway__leaf doorway__leaf--l"><span class="doorway__stripe"></span></div>
        <div class="doorway__leaf doorway__leaf--r"><span class="doorway__stripe"></span></div>
      </div>
    </div>

    <div class="elevator" id="elevator" aria-hidden="true" hidden>
      <div class="elevator__door elevator__door--l"></div>
      <div class="elevator__door elevator__door--r"></div>
      <div class="elevator__display"><span class="elevator__floor"></span></div>
    </div>

    <div class="intro" id="intro" aria-hidden="true" hidden>
      <div class="intro__board">
        <p class="intro__label">${esc(ui.introLabel)}</p>
        <p class="intro__stage">${esc(ui.introStage)}</p>
        <p class="intro__go">${esc(ui.introGo)}</p>
      </div>
      <div class="intro__sweep"><span class="intro__stripe"></span><span class="intro__stripe"></span></div>
      <p class="intro__skip">${esc(ui.introSkip)}</p>
    </div>

    <p class="boot-status" id="boot-status">${esc(ui.loading)}</p>
    <div class="toast" id="toast" role="status" aria-live="polite" aria-atomic="true"></div>
    <div class="sr-only" id="announcer" aria-live="polite" aria-atomic="true"></div>`
}

/* ────────────────────────── Footer ────────────────────────── */

export function renderFooter(): string {
  const c = ui.credit
  return `<footer class="site-footer">
        <p class="site-footer__owner">© ${new Date().getFullYear()} ${esc(person.name)}</p>
        <p class="site-footer__credit">${esc(c.before)} <a href="${esc(c.url)}" rel="noopener">${esc(c.name)}</a> ${esc(c.by)} <a href="${esc(c.authorUrl)}" rel="noopener">${esc(c.author)}</a></p>
      </footer>`
}
