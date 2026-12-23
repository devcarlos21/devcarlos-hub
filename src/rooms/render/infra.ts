// 03 · Infra & Seguridad — "Me encanta la infraestructura" rack, request path diagram, hardening.
import { hardening, infraFocus, infraPipeline } from '../../content'
import { ui } from '../copy'
import { esc, pad2, roomHead, section } from '../html'

const t = ui.infra

/** Small line glyphs per pipeline stage, drawn on a 24×24 grid. */
const GLYPHS: string[] = [
  // Internet: globe
  '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5M12 3.5C9.4 5.9 8.2 8.7 8.2 12s1.2 6.1 3.8 8.5"/>',
  // Cloudflare: shield
  '<path d="M12 3.5 19 6v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  // Access + Tunnel: tunnel arch
  '<path d="M4 19.5V12a8 8 0 0 1 16 0v7.5"/><path d="M8 19.5V12a4 4 0 0 1 8 0v7.5"/>',
  // Caddy: blue-green switch
  '<rect x="3.5" y="5" width="17" height="5.5" rx="1"/><rect x="3.5" y="13.5" width="17" height="5.5" rx="1"/><circle cx="7" cy="7.75" r="1"/><circle cx="7" cy="16.25" r="1"/>',
  // App + BFF: layers
  '<path d="m12 4 8.5 4.5L12 13 3.5 8.5z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5"/><path d="m3.5 16 8.5 4.5 8.5-4.5"/>',
  // PostgreSQL: database
  '<ellipse cx="12" cy="6" rx="7.5" ry="2.5"/><path d="M4.5 6v12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5V6"/><path d="M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>',
]

/** Glyphs for the six infrastructure areas (same order as infraFocus.areas). */
const AREA_GLYPHS: string[] = [
  // Nube y VPS
  '<path d="M7 18.5h10.5a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.6-1.3A4.7 4.7 0 0 0 7 18.5z"/>',
  // Servidores
  '<rect x="4" y="4" width="16" height="7" rx="1"/><rect x="4" y="13" width="16" height="7" rx="1"/><path d="M7.5 7.5h.01M7.5 16.5h.01M11 7.5h5M11 16.5h5"/>',
  // Regiones y disponibilidad
  '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17"/><circle cx="12" cy="12" r="3"/>',
  // Rendimiento
  '<path d="M4.5 16a7.5 7.5 0 1 1 15 0"/><path d="m12 16 4-5"/><path d="M4 19.5h16"/>',
  // Respaldos
  '<path d="M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z"/><path d="M4 7v10c0 1.7 3.6 3 8 3"/><path d="M20 7v4"/><path d="m15 17 2.5 2.5L21 15"/>',
  // Redes
  '<circle cx="12" cy="5.5" r="2"/><circle cx="5.5" cy="18.5" r="2"/><circle cx="18.5" cy="18.5" r="2"/><path d="M12 7.5v4M12 11.5l-5 5M12 11.5l5 5"/>',
]

const glyph = (body: string, cls: string): string =>
  `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`

/** The infraFocus block: a server rack where every 1U unit is an area I operate. */
function rack(): string {
  const units = infraFocus.areas
    .map(
      (a, i) => `<li class="nf-unit">
      <span class="nf-unit__ear" aria-hidden="true"></span>
      <span class="nf-unit__leds" aria-hidden="true"><span class="nf-led nf-led--pwr"></span><span class="nf-led nf-led--act nf-led--${i % 3}"></span><span class="nf-led nf-led--net"></span></span>
      <span class="nf-unit__id screen-only" aria-hidden="true">U${pad2(i + 1)}</span>
      ${glyph(AREA_GLYPHS[i] ?? AREA_GLYPHS[0], 'nf-unit__glyph')}
      <span class="nf-unit__text"><strong class="nf-unit__title">${esc(a.title)}</strong><span class="nf-unit__sep print-only">: </span><span class="nf-unit__desc">${esc(a.text)}</span></span>
      <span class="nf-unit__vent" aria-hidden="true"></span>
      <span class="nf-unit__ear" aria-hidden="true"></span>
    </li>`,
    )
    .join('\n')

  return `<section class="nf-focus" aria-labelledby="nf-focus-title" data-reveal>
  <div class="nf-focus__intro">
    <h3 class="nf-focus__title" id="nf-focus-title">${esc(infraFocus.title)}</h3>
    <p class="nf-focus__text">${esc(infraFocus.text)}</p>
  </div>
  <div class="nf-rack">
    <p class="nf-rack__top screen-only" aria-hidden="true"><span>RACK · 6U</span><span class="nf-rack__status"><span class="nf-led nf-led--pwr"></span>${esc(infraFocus.areas.length)}/${esc(infraFocus.areas.length)}</span></p>
    <ul class="nf-units" aria-label="${esc(t.rack)}">
      ${units}
    </ul>
  </div>
</section>`
}

function diagram(): string {
  const nodes = infraPipeline
    .map(
      (s, i) => `<li class="nf-node${i === 1 ? ' nf-node--gate' : ''}">
      <span class="nf-node__icon">${glyph(GLYPHS[i] ?? GLYPHS[0], 'nf-node__glyph')}</span>
      <span class="nf-node__text"><span class="nf-node__step">${pad2(i + 1)}</span><strong class="nf-node__name">${esc(s.name)}</strong><span class="nf-node__detail">${esc(s.detail)}</span></span>
    </li>`,
    )
    .join('\n')

  // Four packets on one loop; the third one is rejected at Cloudflare.
  const packets = [0, 1, 2, 3]
    .map((i) =>
      i === 2
        ? `<span class="nf-pkt nf-pkt--${i} nf-pkt--bad"><span class="nf-pkt__dot"></span><span class="nf-pkt__x">✕</span></span>`
        : `<span class="nf-pkt nf-pkt--${i}"><span class="nf-pkt__dot"></span></span>`,
    )
    .join('')

  return `<figure class="nf-diagram screen-only" aria-labelledby="nf-diagram-cap" data-reveal>
  <figcaption class="nf-diagram__cap" id="nf-diagram-cap">${esc(t.diagram)}</figcaption>
  <p class="nf-diagram__lede">${esc(t.lede)}</p>
  <div class="nf-flow">
    <div class="nf-track" aria-hidden="true">${packets}</div>
    <ol class="nf-nodes">
      ${nodes}
    </ol>
  </div>
  <p class="nf-legend" aria-hidden="true"><span class="nf-legend__ok"><span class="nf-legend__dot"></span>${esc(t.legendOk)}</span><span class="nf-legend__bad"><span class="nf-legend__x">✕</span>${esc(t.legendBad)}</span></p>
</figure>`
}

function cards(): string {
  return `<section class="nf-hard screen-only" aria-labelledby="nf-hard-title">
  <h3 class="rm-subhead" id="nf-hard-title" data-reveal>${esc(t.hardening)}</h3>
  <ul class="nf-cards">
    ${hardening
      .map(
        (h, i) => `<li class="nf-card" data-reveal>
      <p class="nf-card__id">${pad2(i + 1)}</p>
      <h4 class="nf-card__title">${esc(h.title)}</h4>
      <p class="nf-card__text">${esc(h.text)}</p>
    </li>`,
      )
      .join('\n')}
  </ul>
</section>`
}

export function render(): string {
  return section('infra', `${roomHead('infra', t.title, { printTitle: t.printTitle })}\n${rack()}\n${diagram()}\n${cards()}`)
}
