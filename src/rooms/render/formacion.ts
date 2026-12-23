// 05 · Formación — laminated credentials on a lanyard, then courses + languages as tiles.
import { courses, education, languages, person } from '../../content'
import { ui } from '../copy'
import { esc, roomHead, section } from '../html'

const t = ui.formacion

const initials = person.name
  .split(/\s+/)
  .map((w) => w.charAt(0).toUpperCase())
  .join('')
  .slice(0, 2)

function credential(e: (typeof education)[number], i: number): string {
  return `<li class="ed-card" data-reveal>
  <span class="ed-card__lanyard" aria-hidden="true"><span class="ed-card__clip"></span></span>
  <article class="ed-card__inner" aria-labelledby="ed-title-${i}">
    <span class="ed-card__slot" aria-hidden="true"></span>
    <p class="ed-card__kind screen-only">${esc(t.credential)}<span class="ed-card__no">${esc(String(i + 1).padStart(3, '0'))}</span></p>
    <div class="ed-card__row">
      <span class="ed-card__mono" aria-hidden="true">${esc(initials)}</span>
      <div class="ed-card__main">
        <p class="ed-card__k screen-only">${esc(t.degree)}</p>
        <h3 class="ed-card__title" id="ed-title-${i}">${esc(e.title)}</h3>
        <p class="ed-card__k screen-only">${esc(t.school)}</p>
        <p class="ed-card__school">${esc(e.school)}<span class="print-only"> · ${esc(e.period)} · ${esc(e.note)}</span></p>
      </div>
    </div>
    <dl class="ed-card__meta screen-only">
      <div><dt>${esc(t.period)}</dt><dd class="ed-card__period">${esc(e.period)}</dd></div>
      <div><dt>${esc(t.status)}</dt><dd>${esc(e.note)}</dd></div>
    </dl>
    <span class="ed-card__holo" aria-hidden="true"></span>
    <span class="ed-card__code" aria-hidden="true"></span>
  </article>
</li>`
}

export function render(): string {
  return section(
    'formacion',
    `${roomHead('formacion', t.title)}
<ul class="ed-cards">
  ${education.map(credential).join('\n')}
</ul>
<section class="ed-more" aria-labelledby="ed-more-title" data-reveal>
  <h3 class="rm-subhead" id="ed-more-title">${esc(t.courses)}</h3>
  <ul class="ed-tiles">
    ${courses
      .map(
        (c) => `<li class="ed-tile"><span class="ed-tile__name">${esc(c.title)}</span><span class="ed-tile__by"><span class="print-only"> — </span>${esc(c.by)}</span></li>`,
      )
      .join('\n    ')}
    <li class="ed-tile ed-tile--langs">
      <span class="ed-tile__name">${esc(t.languages)}<span class="print-only">: </span></span>
      <span class="ed-langs">${languages
        .map((l, i) => `<span class="ed-lang"><strong>${esc(l.name)}</strong> <span class="ed-lang__lvl">${esc(l.level)}</span>${i < languages.length - 1 ? '<span class="print-only">; </span>' : ''}</span>`)
        .join('')}</span>
    </li>
  </ul>
</section>`,
  )
}
