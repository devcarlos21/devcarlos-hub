// PB · Lobby — who I am, availability, building directory and key results.
// Also carries the print-only CV header (the engine's hero is hidden in print).
import { floors, person, stats } from '../../content'
import { ui } from '../copy'
import { esc, pad2, plate, section, title } from '../html'

const t = ui.perfil

/** "%" gets a narrow no-break space before it (Spanish typography, matches "~90 %"). */
export const suffixText = (s: string): string => (s === '%' ? ' %' : s)
const statText = (s: (typeof stats)[number]): string => `${s.prefix}${s.value}${suffixText(s.suffix)}`
const prettyUrl = (u: string): string => u.replace(/^https?:\/\//, '').replace(/\/$/, '')

function directory(): string {
  // Directory plates read top-down, like the one in a real lobby.
  const rows = [...floors]
    .sort((a, b) => b.level - a.level)
    .map((f) => {
      const here = f.id === 'perfil'
      return `<li class="pf-dir__row">
      <a class="pf-dir__link" href="#/${esc(f.id)}"${here ? ' aria-current="page"' : ''}>
        <span class="pf-dir__code">${esc(f.code)}</span>
        <span class="pf-dir__label">${esc(f.label)}</span>
        <span class="pf-dir__blurb">${esc(f.blurb)}</span>
        ${here ? `<span class="pf-dir__here">${esc(t.here)}</span>` : `<span class="pf-dir__unit">${esc(f.unit)}</span>`}
      </a>
    </li>`
    })
    .join('\n')

  return `<nav class="pf-dir screen-only" aria-labelledby="pf-dir-title" data-reveal>
  <p class="pf-dir__head"><span id="pf-dir-title">${esc(t.directory)}</span><span class="pf-dir__hint">${esc(t.directoryHint)}</span></p>
  <ol class="pf-dir__list">
    ${rows}
  </ol>
</nav>`
}

function board(): string {
  const rows = stats
    .map((s, i) => {
      const finalText = statText(s)
      return `<tr>
        <td class="pf-board__idx">${pad2(i + 1)}</td>
        <th scope="row" class="pf-board__label">${esc(s.label)}</th>
        <td class="pf-board__value"><span class="rm-sr">${esc(finalText)}</span><span class="pf-board__num" aria-hidden="true" data-count="${esc(s.value)}" data-prefix="${esc(s.prefix)}" data-suffix="${esc(suffixText(s.suffix))}">${esc(finalText)}</span></td>
      </tr>`
    })
    .join('\n')

  return `<div class="pf-board screen-only" data-reveal>
  <table class="pf-board__table">
    <caption class="pf-board__caption">${esc(t.board)}</caption>
    <thead class="rm-sr"><tr>${t.boardCols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</div>`
}

/** Compact CV header + summary, printed instead of the screen layout. */
function printHeader(): string {
  const contact = [
    `<a href="mailto:${esc(person.email)}">${esc(person.email)}</a>`,
    `<a href="${esc(person.linkedin)}">${esc(prettyUrl(person.linkedin))}</a>`,
    `<a href="${esc(person.github)}">${esc(prettyUrl(person.github))}</a>`,
    esc(person.location),
  ]
  return `<div class="pf-cv print-only">
  <p class="pf-cv__name">${esc(person.fullName)}</p>
  <p class="pf-cv__role">${esc(person.role)} ${esc(person.focus)}</p>
  <p class="pf-cv__contact">${contact.join('<span class="pf-cv__sep"> · </span>')}</p>
  <h3 class="pf-cv__h">${esc(t.printSummary)}</h3>
  <p class="pf-cv__summary">${esc(person.pitch)} ${esc(person.sub)}</p>
  <h3 class="pf-cv__h">${esc(t.printResults)}</h3>
  <ul class="pf-cv__results">
    ${stats.map((s) => `<li><strong>${esc(statText(s))}</strong> ${esc(s.label)}</li>`).join('\n    ')}
  </ul>
</div>`
}

export function render(): string {
  return section(
    'perfil',
    `${printHeader()}
<div class="pf-grid screen-only">
  <div class="pf-intro">
    <header class="rm-head">
      ${plate('perfil', person.name, person.role)}
      ${title('perfil', t.title)}
      <p class="rm-lede" data-reveal>${esc(person.pitch)}</p>
      <p class="pf-sub" data-reveal>${esc(person.sub)}</p>
      <p class="pf-avail" data-reveal><span class="pf-avail__dot" aria-hidden="true"></span>${esc(person.availability)}</p>
    </header>
    ${board()}
  </div>
  ${directory()}
</div>`,
  )
}
