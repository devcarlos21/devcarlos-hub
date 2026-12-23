// 04 · Stack — "Setup actual" sheet: daily production stack, full spec, other experience.
import { alsoWorked, coreStack, skills } from '../../content'
import { ui } from '../copy'
import { esc, plate, section, title } from '../html'

const t = ui.stack

/** Line cat peeking from behind the sheet's top-right edge. Decorative. */
const cat = `<svg class="st-cat" viewBox="0 0 64 46" aria-hidden="true" focusable="false">
  <path class="st-cat__head" d="M10 46V16L8 3l11 8h26l11-8-2 13v30"/>
  <path class="st-cat__ear" d="m12 7 4 4M52 7l-4 4"/>
  <g class="st-cat__eyes"><ellipse cx="24" cy="21" rx="2.4" ry="2.8"/><ellipse cx="40" cy="21" rx="2.4" ry="2.8"/></g>
  <path class="st-cat__nose" d="m30 26 2 1.6 2-1.6"/>
  <path class="st-cat__whisk" d="M4 24h11M5 29l10-2M60 24H49M59 29l-10-2"/>
</svg>`

export function render(): string {
  const rows = skills
    .map(
      (g) => `<div class="st-row">
        <dt class="st-row__key">${esc(g.group)}</dt>
        <dd class="st-row__val"><ul class="st-items">${g.items.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></dd>
      </div>`,
    )
    .join('\n')

  return section(
    'stack',
    `<div class="st-sheet" data-reveal>
  ${cat}
  <header class="st-sheet__head">
    ${plate('stack')}
    <p class="st-sheet__kind screen-only">${esc(t.sheet)}</p>
    ${title('stack', t.title, t.printTitle)}
  </header>

  <section class="st-core" aria-labelledby="st-core-title">
    <h3 class="st-core__title" id="st-core-title">${esc(t.core)}</h3>
    <ul class="st-core__list">${coreStack.map((s) => `<li class="st-core__item">${esc(s)}</li>`).join('')}</ul>
  </section>

  <section class="st-spec" aria-labelledby="st-spec-title">
    <h3 class="rm-subhead" id="st-spec-title">${esc(t.groups)}</h3>
    <dl class="st-rows">
      ${rows}
    </dl>
  </section>

  <section class="st-also" aria-labelledby="st-also-title">
    <h3 class="rm-subhead" id="st-also-title">${esc(t.also)}</h3>
    <ul class="st-also__list">
      ${alsoWorked.map((a) => `<li><span class="st-also__name">${esc(a.name)}</span><span class="st-also__note"><span class="print-only"> (</span>${esc(a.note)}<span class="print-only">)</span></span></li>`).join('')}
    </ul>
  </section>
</div>`,
  )
}
