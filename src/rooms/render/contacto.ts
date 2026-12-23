// PH · Contacto — "Canal abierto": direct channels, live local time and (with JS + Turnstile) a form.
// Without a form the room is a single centred column with a big mailto CTA (see rooms.css).
import { floors, person } from '../../content'
import { LIMITS } from '../contact-rules'
import { ui } from '../copy'
import { esc, roomHead, section } from '../html'

const t = ui.contacto
const blurb = floors.find((f) => f.id === 'contacto')?.blurb

function field(opts: {
  id: string
  name: string
  label: string
  type?: string
  autocomplete: string
  maxlength: number
  textarea?: boolean
  inputmode?: string
}): string {
  const common = `id="${opts.id}" name="${opts.name}" required maxlength="${opts.maxlength}" autocomplete="${opts.autocomplete}" aria-describedby="${opts.id}-err"`
  const control = opts.textarea
    ? `<textarea class="ct-input ct-input--area" ${common} rows="6"></textarea>`
    : `<input class="ct-input" type="${opts.type ?? 'text'}" ${common}${opts.inputmode ? ` inputmode="${opts.inputmode}"` : ''} spellcheck="false">`
  return `<div class="ct-field">
      <label class="ct-label" for="${opts.id}">${esc(opts.label)}</label>
      ${control}
      <p class="ct-err" id="${opts.id}-err"></p>
    </div>`
}

function form(): string {
  return `<form class="ct-form" id="ct-form" hidden novalidate aria-labelledby="ct-form-title">
    <h3 class="rm-subhead" id="ct-form-title">${esc(t.formTitle)}</h3>
    ${field({ id: 'ct-name', name: 'name', label: t.name, autocomplete: 'name', maxlength: LIMITS.name.max })}
    ${field({ id: 'ct-email', name: 'email', label: t.emailField, type: 'email', autocomplete: 'email', inputmode: 'email', maxlength: LIMITS.email.max })}
    ${field({ id: 'ct-message', name: 'message', label: t.message, autocomplete: 'off', maxlength: LIMITS.message.max, textarea: true })}
    <div class="ct-hp" aria-hidden="true">
      <label for="ct-website">${esc(t.honeypot)}</label>
      <input id="ct-website" name="website" type="text" value="" tabindex="-1" autocomplete="off" aria-hidden="true">
    </div>
    <div class="ct-turnstile" data-turnstile></div>
    <div class="ct-actions">
      <button type="submit" class="rm-btn ct-send">${esc(t.send)}</button>
      <p class="ct-status" role="status" aria-live="polite"></p>
    </div>
  </form>`
}

export function render(): string {
  return section(
    'contacto',
    `${roomHead('contacto', t.title, { lede: blurb })}
<div class="ct-grid">
  <div class="ct-channels" data-reveal>
    <div class="ct-cta">
      <a class="rm-btn ct-cta__mail" href="mailto:${esc(person.email)}">${esc(t.mailCta)}</a>
      <a class="rm-btn rm-btn--ghost ct-cta__alt" href="${esc(person.linkedin)}" rel="noopener noreferrer" target="_blank">${esc(t.linkedin)}<span class="rm-sr"> (${esc(t.newTab)})</span></a>
      <a class="rm-btn rm-btn--ghost ct-cta__alt" href="${esc(person.github)}" rel="noopener noreferrer" target="_blank">${esc(t.github)}<span class="rm-sr"> (${esc(t.newTab)})</span></a>
    </div>
    <div class="ct-email">
      <p class="ct-k">${esc(t.email)}</p>
      <p class="ct-email__row">
        <a class="ct-email__link" href="mailto:${esc(person.email)}">${esc(person.email)}</a>
        <button type="button" class="rm-btn rm-btn--ghost ct-copy" data-copy="${esc(person.email)}" hidden>${esc(t.copy)}</button>
      </p>
      <p class="ct-toast" role="status" aria-live="polite"></p>
    </div>
    <dl class="ct-list">
      <div class="ct-list__row"><dt class="ct-k">${esc(t.location)}</dt><dd>${esc(person.location)}</dd></div>
      <div class="ct-list__row"><dt class="ct-k">${esc(t.localTime)}</dt><dd class="ct-time"><span class="ct-time__dot" aria-hidden="true"></span><time class="ct-clock" hidden></time><span class="ct-time__tz">${esc(person.timezoneLabel)}</span></dd></div>
    </dl>
  </div>
  ${form()}
</div>`,
  )
}
