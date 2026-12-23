// 01 · Experiencia — a rally stage: each role is a time control (TC), achievements are numbered.
import { experience } from '../../content'
import { ui } from '../copy'
import { chips, esc, pad2, roomHead, section, swap } from '../html'

const t = ui.experiencia
const LAMP_SPLIT = /~\s?90\s?%/

/** Horizontal stage profile shown above the time controls on wide screens. */
function stageRoute(): string {
  const n = experience.length
  // Time controls sit over the centre of each column.
  const xs = experience.map((_, i) => Math.round(((i + 0.5) / n) * 1000))
  const markers = xs
    .map(
      (x, i) => `<g transform="translate(${x} 58)"><g class="xp-route__tc">
      <rect x="-26" y="-14" width="52" height="28" rx="2" class="xp-route__tc-box"/>
      <text x="0" y="5" text-anchor="middle" class="xp-route__tc-text">TC${i + 1}</text>
    </g></g>`,
    )
    .join('')
  return `<svg class="xp-route xp-route--h" viewBox="0 0 1000 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
  <path class="xp-route__guide" d="M20 58 H980"/>
  <path class="xp-route__path" pathLength="1" d="M20 58 C 90 58, 110 30, 170 30 S 230 70, 250 58 S 330 20, 400 34 S 470 82, 540 70 S 640 26, 700 40 S 740 66, 750 58 S 840 30, 900 44 S 960 58, 980 58"/>
  <g class="xp-route__end" transform="translate(20 58)"><circle r="6"/></g>
  <text x="20" y="92" class="xp-route__label">${esc(t.start)}</text>
  <g class="xp-route__end" transform="translate(980 58)"><circle r="6"/></g>
  <text x="980" y="92" text-anchor="end" class="xp-route__label">${esc(t.finish)}</text>
  ${markers}
</svg>`
}

/** Narrow vertical route segment that runs beside each role on mobile. */
const legRoute = `<svg class="xp-leg" viewBox="0 0 24 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <path class="xp-leg__guide" d="M12 0 V100"/>
  <path class="xp-leg__path" pathLength="1" d="M12 0 C 12 12, 4 18, 6 30 S 20 46, 16 60 S 6 78, 12 100"/>
</svg>`

function role(r: (typeof experience)[number], i: number): string {
  const tc = `TC${i + 1}`
  const splits = r.points
    .map((p, j) => {
      const lamp = LAMP_SPLIT.test(p)
      return `<tr${lamp ? ' class="is-best"' : ''}>
          <th scope="row" class="xp-split__id">${pad2(j + 1)}${lamp ? '<span class="xp-split__lamp" aria-hidden="true"></span>' : ''}</th>
          <td class="xp-split__text">${esc(p)}</td>
        </tr>`
    })
    .join('\n')

  return `<article class="xp-tc" aria-labelledby="xp-role-${i}" data-reveal>
  ${legRoute}
  <div class="xp-tc__body">
    <header class="xp-tc__head">
      <p class="xp-tc__meta"><span class="xp-tc__badge screen-only" aria-hidden="true">${esc(tc)}</span><time class="xp-tc__period">${esc(r.period)}</time></p>
      <h3 class="xp-tc__role" id="xp-role-${i}">${esc(r.role)}</h3>
      <p class="xp-tc__context">${esc(r.context)}<span class="xp-tc__place"><span class="print-only"> · </span>${esc(r.place)}</span></p>
      <div class="xp-tc__stack"><span class="print-only">${esc(t.stack)}: </span>${chips(r.stack, `${t.stack}: ${r.role}`)}</div>
    </header>
    <table class="xp-split">
      <caption class="xp-split__caption">${swap(`${t.splits} · ${tc}`, t.splits)}</caption>
      <thead><tr><th scope="col">${esc(t.splitCol)}</th><th scope="col">${esc(t.resultCol)}</th></tr></thead>
      <tbody>
        ${splits}
      </tbody>
    </table>
  </div>
</article>`
}

export function render(): string {
  return section(
    'experiencia',
    `${roomHead('experiencia', t.title, { printTitle: t.printTitle })}
<div class="xp-stage screen-only" data-reveal>${stageRoute()}</div>
<div class="xp-tcs">
  ${experience.map(role).join('\n')}
</div>`,
  )
}
