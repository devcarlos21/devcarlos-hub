// B1 · Pits / Garage — the off-hours floor: GT3 #42, a 4x4 and a pegboard of interests.
import { hobbies } from '../../content'
import { ui } from '../copy'
import { esc, roomHead, section } from '../html'

const t = ui.garage

/** Wheel centred on (0,0); the inner group is what spins. */
function wheel(x: number, y: number, kind: 'gt' | 'at'): string {
  if (kind === 'gt') {
    const spokes = [0, 72, 144, 216, 288]
      .map((a) => {
        const r = (a * Math.PI) / 180
        return `<path d="M0 0L${(Math.cos(r) * 12).toFixed(2)} ${(Math.sin(r) * 12).toFixed(2)}"/>`
      })
      .join('')
    return `<g transform="translate(${x} ${y})"><g class="gr-wheel">
      <circle class="gr-tyre" r="21"/>
      <circle class="gr-rim" r="13.5"/>
      <g class="gr-spokes">${spokes}</g>
      <circle class="gr-hub" r="3"/>
    </g></g>`
  }
  const lugs = [0, 60, 120, 180, 240, 300]
    .map((a) => {
      const r = (a * Math.PI) / 180
      return `<circle class="gr-hub" cx="${(Math.cos(r) * 9).toFixed(2)}" cy="${(Math.sin(r) * 9).toFixed(2)}" r="1.8"/>`
    })
    .join('')
  return `<g transform="translate(${x} ${y})"><g class="gr-wheel">
      <circle class="gr-tyre" r="28"/>
      <circle class="gr-tread" r="25"/>
      <circle class="gr-rim gr-rim--at" r="15"/>
      ${lugs}
      <circle class="gr-hub" r="4"/>
    </g></g>`
}

const gt3 = `<svg class="gr-svg" viewBox="0 0 360 130" role="img" aria-labelledby="gr-gt3-alt" focusable="false">
  <title id="gr-gt3-alt">${esc(t.gt3Alt)}</title>
  <defs>
    <clipPath id="gr-gt3-body">
      <path d="M30 100 28 78q2-8 16-10l68-4c26-20 48-26 84-26 30 0 48 8 66 22l56 10q18 4 22 16l2 14h-34a26 26 0 0 0-52 0H108a26 26 0 0 0-52 0z"/>
    </clipPath>
  </defs>
  <path class="gr-ground" d="M8 118H352"/>
  <g class="gr-wing"><path d="M44 57l4 11M62 57l2 9"/><rect x="24" y="50" width="50" height="7" rx="1"/></g>
  <path class="gr-body gr-body--gt" d="M30 100 28 78q2-8 16-10l68-4c26-20 48-26 84-26 30 0 48 8 66 22l56 10q18 4 22 16l2 14h-34a26 26 0 0 0-52 0H108a26 26 0 0 0-52 0z"/>
  <g clip-path="url(#gr-gt3-body)" class="gr-stripes"><rect x="20" y="75" width="330" height="5"/><rect x="20" y="84" width="330" height="5"/></g>
  <path class="gr-glass" d="M122 64c22-16 40-20 72-20 26 0 42 6 56 16z"/>
  <path class="gr-seam" d="M190 45v19M140 66v32M214 62l2 36"/>
  <path class="gr-glass" d="M326 76l12 2 1 5-11-1z"/>
  <path class="gr-seam" d="M316 104h30"/>
  <g class="gr-roundel"><circle cx="172" cy="82" r="14"/><text x="172" y="87.5" text-anchor="middle">42</text></g>
  ${wheel(82, 98, 'gt')}
  ${wheel(282, 98, 'gt')}
</svg>`

const offroad = `<svg class="gr-svg" viewBox="0 0 340 160" role="img" aria-labelledby="gr-4x4-alt" focusable="false">
  <title id="gr-4x4-alt">${esc(t.offroadAlt)}</title>
  <path class="gr-ground" d="M8 146H332"/>
  <g class="gr-bar">
    <path class="gr-seam" d="M120 34v3M196 34v3"/>
    <rect class="gr-bar__box" x="108" y="24" width="100" height="10" rx="1"/>
    <rect class="gr-light" x="113" y="26.5" width="18" height="5"/>
    <rect class="gr-light" x="136" y="26.5" width="18" height="5"/>
    <rect class="gr-light" x="159" y="26.5" width="18" height="5"/>
    <rect class="gr-light" x="182" y="26.5" width="18" height="5"/>
  </g>
  <path class="gr-body gr-body--4x4" d="M24 112V62l10-25h172l30 27 64 6q14 2 16 14l2 28h-22a34 34 0 0 0-68 0H112a34 34 0 0 0-68 0z"/>
  <path class="gr-clad" d="M24 98h20M112 98h116M296 98h22"/>
  <path class="gr-glass" d="M44 44h60v18H40zM116 44h84l22 18H116z"/>
  <path class="gr-seam" d="M110 44v64M170 66v40"/>
  <rect class="gr-bumper" x="300" y="100" width="24" height="10" rx="1"/>
  <rect class="gr-bumper" x="16" y="100" width="14" height="10" rx="1"/>
  <path class="gr-glass" d="M306 74l10 2v6l-10-1z"/>
  ${wheel(78, 118, 'at')}
  ${wheel(262, 118, 'at')}
</svg>`

/** 24×24 line icons for the pegboard (stroke-only, currentColor). */
const ICONS: Record<string, string> = {
  gt3: '<path d="M2.5 15.5V13l4-1.5 3-3.5h5.5l4 3.5 2.5.8v3.2"/><circle cx="7" cy="16" r="2"/><circle cx="17" cy="16" r="2"/><path d="M9 16h6"/>',
  rally: '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3.5h4M12 3.5v3M18 7l1.5-1.5"/>',
  '4x4': '<path d="m2.5 19 6-9 4 5.5 2.5-3.5 6.5 7z"/><circle cx="17" cy="6" r="1.8"/>',
  games:
    '<path d="M7 8h10a4.5 4.5 0 0 1 4.3 5.8l-.9 3a2.2 2.2 0 0 1-3.7.9L14.5 15h-5l-2.2 2.7a2.2 2.2 0 0 1-3.7-.9l-.9-3A4.5 4.5 0 0 1 7 8z"/><path d="M8 10.5v3M6.5 12h3"/><path d="M15.5 11h.01M17.5 13h.01"/>',
  cats: '<path d="M5 20v-9L4 4l4.5 3.5h7L20 4l-1 7v9z"/><path d="M9.5 12.5v1M14.5 12.5v1M11 16.5l1 .8 1-.8"/>',
  rock: '<path d="m13.5 10.5 6-6M18 3l3 3"/><path d="M11 9.5a3 3 0 0 0-3 1.2c-.6.8-1.8.9-2.8 1.3-2.6 1-3 4.6-.8 6.6 2 2.2 5.6 1.8 6.6-.8.4-1 .5-2.2 1.3-2.8a3 3 0 0 0 1.2-3z"/><circle cx="9" cy="15" r="1.3"/>',
  movies: '<rect x="3.5" y="9" width="17" height="11" rx="1"/><path d="M3.5 9 5 4.5h15L20.5 9M9 4.5 10.5 9M14.5 4.5 16 9"/>',
  food: '<path d="M3 17a9 9 0 0 1 18 0z"/><path d="M6.5 13.5c1-1 2-.5 3-1.2s2-.3 3-.9 2 0 3-.6 1.7.2 2.3.4"/>',
}

const icon = (key: string): string =>
  `<svg class="gr-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[key] ?? ICONS.gt3}</svg>`

export function render(): string {
  return section(
    'garage',
    `${roomHead('garage', t.title, { lede: t.lede })}
<div class="gr-bay" data-reveal>
  <figure class="gr-vehicle gr-vehicle--gt3" tabindex="0">
    ${gt3}
    <figcaption class="gr-cap">${esc(t.gt3)}</figcaption>
  </figure>
  <figure class="gr-vehicle gr-vehicle--4x4" tabindex="0">
    ${offroad}
    <figcaption class="gr-cap">${esc(t.offroad)}</figcaption>
  </figure>
</div>
<section class="gr-board" aria-labelledby="gr-board-title">
  <h3 class="rm-subhead" id="gr-board-title" data-reveal>${esc(t.board)}</h3>
  <ul class="gr-cards">
    ${hobbies
      .map(
        (h) => `<li class="gr-card" data-reveal>
      ${icon(h.key)}
      <h4 class="gr-card__title">${esc(h.title)}</h4>
      <p class="gr-card__text">${esc(h.text)}</p>
    </li>`,
      )
      .join('\n    ')}
  </ul>
</section>`,
  )
}
