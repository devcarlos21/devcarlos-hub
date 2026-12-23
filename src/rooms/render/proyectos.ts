// 02 · Proyectos — three garage bays: pit board with the key metric, then the case study.
// The striped roll-up shutter is a decorative entrance (rises on enter); content is never hidden at rest.
import { projects } from '../../content'
import { ui } from '../copy'
import { chips, esc, pad2, roomHead, section } from '../html'

const t = ui.proyectos

function bay(p: (typeof projects)[number], i: number): string {
  const n = pad2(i + 1)
  const id = `pj-bay-${n}`
  const notDeployed = /no desplegado/i.test(p.tag)
  return `<article class="pj-bay${notDeployed ? ' pj-bay--design' : ''}" aria-labelledby="${id}-title" data-reveal>
  <p class="pj-bay__plate screen-only"><span class="pj-bay__num screen-only" aria-hidden="true">${esc(t.bay)} ${esc(n)}</span><span class="pj-bay__tag">${esc(p.tag)}</span></p>
  <p class="pj-pit screen-only">
    <span class="pj-pit__value${p.metric.value.length > 5 ? ' pj-pit__value--word' : ''}">${esc(p.metric.value)}</span>
    <span class="pj-pit__label">${esc(p.metric.label)}</span>
  </p>
  <div class="pj-bay__opening">
    <div class="pj-bay__body">
      <h3 class="pj-bay__title" id="${id}-title">${esc(p.title)}</h3>
      <p class="pj-bay__meta print-only">${esc(p.tag)} · ${esc(/\d/.test(p.metric.value) ? `${p.metric.value} ${p.metric.label}` : p.metric.label)}</p>
      <p class="pj-bay__summary">${esc(p.summary)}</p>
      <h4 class="pj-bay__sub">${esc(t.did)}</h4>
      <ul class="pj-bay__did">
        ${p.did.map((d) => `<li>${esc(d)}</li>`).join('\n        ')}
      </ul>
      <div class="pj-bay__stack"><h4 class="pj-bay__sub">${esc(t.stack)}</h4>${chips(p.stack)}</div>
    </div>
    <span class="pj-shutter" aria-hidden="true"><span class="pj-shutter__label">${esc(p.title)}</span><span class="pj-shutter__handle"></span></span>
  </div>
</article>`
}

export function render(): string {
  return section(
    'proyectos',
    `${roomHead('proyectos', t.title, { printTitle: t.printTitle })}
<div class="pj-bays">
  ${projects.map(bay).join('\n')}
</div>`,
  )
}
