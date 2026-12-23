// PH · Contacto — copy button, live local clock and the contact form (docs/backend.md §5).
// The form is revealed only when a Turnstile site key exists; mailto is always available.
import { person } from '../../content'
import { normalise, validate, type FieldCode, type FieldName } from '../contact-rules'
import { setMotion } from '../motion'
import { msg } from '../runtime-copy'
import type { RoomEnhancer } from '../types'

const TZ = person.timezone
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'FORBIDDEN_ORIGIN'
  | 'TURNSTILE_FAILED'
  | 'METHOD_NOT_ALLOWED'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'SERVICE_UNAVAILABLE'

interface ApiResponse {
  ok?: boolean
  requestId?: string
  error?: {
    code?: ApiErrorCode | string
    message?: string
    fields?: Partial<Record<'name' | 'email' | 'message' | 'turnstileToken', FieldCode>>
  }
}

interface TurnstileApi {
  render(el: HTMLElement, opts: Record<string, unknown>): string | undefined
  reset(id?: string): void
  remove?(id?: string): void
}

const MESSAGES: Record<FieldName, Partial<Record<FieldCode, string>>> = {
  name: {
    required: msg.errors.nameRequired,
    too_short: msg.errors.nameShort,
    too_long: msg.errors.nameLong,
    invalid: msg.errors.nameInvalid,
  },
  email: { required: msg.errors.emailRequired, invalid: msg.errors.emailInvalid, too_long: msg.errors.emailLong },
  message: {
    required: msg.errors.messageRequired,
    too_short: msg.errors.messageShort,
    too_long: msg.errors.messageLong,
    invalid: msg.errors.messageInvalid,
  },
}

function env(): { apiBase: string; siteKey: string } {
  // Read lazily so this module also loads in Node (where import.meta.env is undefined).
  const e = import.meta.env as Record<string, unknown> | undefined
  const apiBase = typeof e?.VITE_API_BASE === 'string' ? e.VITE_API_BASE.replace(/\/+$/, '') : ''
  const siteKey = typeof e?.VITE_TURNSTILE_SITE_KEY === 'string' ? e.VITE_TURNSTILE_SITE_KEY.trim() : ''
  return { apiBase, siteKey }
}

let turnstileScript: Promise<TurnstileApi> | null = null
function loadTurnstile(): Promise<TurnstileApi> {
  const w = window as unknown as { turnstile?: TurnstileApi }
  if (w.turnstile) return Promise.resolve(w.turnstile)
  turnstileScript ??= new Promise<TurnstileApi>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = TURNSTILE_SRC
    s.async = true
    s.defer = true
    s.onload = () => (w.turnstile ? resolve(w.turnstile) : reject(new Error('turnstile missing')))
    s.onerror = () => {
      turnstileScript = null
      s.remove()
      reject(new Error('turnstile load failed'))
    }
    document.head.appendChild(s)
  })
  return turnstileScript
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    ta.style.pointerEvents = 'none'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}

export function enhance(el: HTMLElement): RoomEnhancer {
  const { apiBase, siteKey } = env()
  const clock = el.querySelector<HTMLTimeElement>('.ct-clock')
  const toast = el.querySelector<HTMLElement>('.ct-toast')
  const copyBtn = el.querySelector<HTMLButtonElement>('.ct-copy')
  const formEl = el.querySelector<HTMLFormElement>('.ct-form')

  let clockTimer = 0
  let toastTimer = 0

  // ---- clock
  const fmt = new Intl.DateTimeFormat('es', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false })
  const isoFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const tick = (): void => {
    if (!clock) return
    const now = new Date()
    clock.textContent = fmt.format(now)
    clock.dateTime = isoFmt.format(now).replace(', ', 'T')
  }

  // ---- copy
  if (copyBtn) {
    copyBtn.hidden = false
    copyBtn.addEventListener('click', async () => {
      const ok = await copyText(copyBtn.dataset.copy ?? person.email)
      if (!toast) return
      window.clearTimeout(toastTimer)
      toast.textContent = ok ? msg.copied : msg.copyFailed
      toast.classList.add('is-on')
      toastTimer = window.setTimeout(() => {
        toast.classList.remove('is-on')
        toast.textContent = ''
      }, 2400)
    })
  }

  // ---- form (only with a Turnstile site key; otherwise mailto stays the channel)
  let widgetId: string | undefined
  let token = ''
  let sending = false
  let turnstileApi: TurnstileApi | null = null

  const status = formEl?.querySelector<HTMLElement>('.ct-status') ?? null
  const sendBtn = formEl?.querySelector<HTMLButtonElement>('.ct-send') ?? null
  const widgetEl = formEl?.querySelector<HTMLElement>('[data-turnstile]') ?? null

  const setStatus = (text: string, kind: 'info' | 'ok' | 'error' = 'info'): void => {
    if (!status) return
    status.textContent = text
    status.dataset.kind = kind
  }

  const setFieldError = (name: FieldName, text: string): void => {
    const input = formEl?.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null
    const err = formEl?.querySelector<HTMLElement>(`#ct-${name}-err`)
    if (input) {
      if (text) input.setAttribute('aria-invalid', 'true')
      else input.removeAttribute('aria-invalid')
    }
    if (err) err.textContent = text
  }

  const showErrors = (errs: Partial<Record<FieldName, FieldCode>>): boolean => {
    let first: FieldName | null = null
    for (const name of ['name', 'email', 'message'] as const) {
      const code = errs[name]
      setFieldError(name, code ? (MESSAGES[name][code] ?? msg.fixFields) : '')
      if (code && !first) first = name
    }
    if (first) (formEl?.elements.namedItem(first) as HTMLElement | null)?.focus()
    return first !== null
  }

  const resetWidget = (): void => {
    token = ''
    try {
      turnstileApi?.reset(widgetId)
    } catch {
      /* widget gone */
    }
  }

  const mountTurnstile = async (): Promise<void> => {
    if (!widgetEl || widgetId !== undefined || !siteKey) return
    try {
      setStatus(msg.verifyLoading)
      turnstileApi = await loadTurnstile()
      if (widgetId !== undefined) return
      widgetId = turnstileApi.render(widgetEl, {
        sitekey: siteKey,
        theme: 'light',
        language: 'es',
        size: 'flexible',
        action: 'contact',
        callback: (tok: string) => {
          token = tok
          if (status?.textContent === msg.verify) setStatus('')
        },
        'expired-callback': () => {
          token = ''
        },
        'error-callback': () => {
          token = ''
          setStatus(msg.verifyFailed, 'error')
        },
      })
      if (status?.textContent === msg.verifyLoading) setStatus('')
    } catch {
      setStatus(msg.verifyFailed, 'error')
    }
  }

  let cooldownTimer = 0
  const endCooldown = (): void => {
    window.clearTimeout(cooldownTimer)
    cooldownTimer = 0
    if (sendBtn && !sending) sendBtn.disabled = false
  }

  const withRef = (text: string, requestId?: string): string =>
    requestId ? `${text} ${msg.reference}: ${requestId}` : text

  /** Maps the Worker's error catalogue (docs/backend.md §5) to UI copy. */
  const handleError = (res: Response, b: ApiResponse): void => {
    const requestId = b.requestId ?? res.headers.get('X-Request-Id') ?? undefined
    const code = b.error?.code
    switch (code) {
      case 'VALIDATION_ERROR': {
        const fields = b.error?.fields ?? {}
        const fieldErrs: Partial<Record<FieldName, FieldCode>> = {}
        for (const n of ['name', 'email', 'message'] as const) {
          const c = fields[n]
          if (c) fieldErrs[n] = c
        }
        const hasField = showErrors(fieldErrs)
        if (fields.turnstileToken && !hasField) setStatus(msg.verify, 'error')
        else setStatus(msg.fixFields, 'error')
        break
      }
      case 'TURNSTILE_FAILED':
        setStatus(msg.api.turnstile, 'error')
        break
      case 'PAYLOAD_TOO_LARGE':
        setStatus(msg.api.tooLarge, 'error')
        break
      case 'RATE_LIMITED': {
        const retry = Number(res.headers.get('Retry-After'))
        const seconds = Number.isFinite(retry) && retry > 0 ? Math.min(retry, 600) : 60
        setStatus(msg.api.rateLimited, 'error')
        window.clearTimeout(cooldownTimer)
        cooldownTimer = window.setTimeout(endCooldown, seconds * 1000)
        break
      }
      case 'SERVICE_UNAVAILABLE':
        setStatus(withRef(msg.api.unavailable, requestId), 'error')
        break
      case 'INTERNAL_ERROR':
        setStatus(withRef(msg.api.internal, requestId), 'error')
        break
      // BAD_REQUEST, FORBIDDEN_ORIGIN, METHOD_NOT_ALLOWED, UNSUPPORTED_MEDIA_TYPE, unknown
      default:
        setStatus(withRef(msg.api.generic, requestId), 'error')
    }
  }

  if (formEl && siteKey) {
    formEl.hidden = false
    el.querySelector('.rm--contacto')?.classList.add('ct-has-form')

    // Clear a field's error as soon as the user edits it.
    formEl.addEventListener('input', (e) => {
      const target = e.target as HTMLInputElement | null
      const n = target?.name as FieldName | undefined
      if (n === 'name' || n === 'email' || n === 'message') setFieldError(n, '')
    })

    formEl.addEventListener('submit', async (e) => {
      e.preventDefault()
      if (sending) return
      const data = new FormData(formEl)
      const values = {
        name: String(data.get('name') ?? ''),
        email: String(data.get('email') ?? ''),
        message: String(data.get('message') ?? ''),
      }
      if (showErrors(validate(values))) {
        setStatus(msg.fixFields, 'error')
        return
      }
      if (!token) {
        setStatus(msg.verify, 'error')
        widgetEl?.scrollIntoView({ block: 'nearest' })
        return
      }

      sending = true
      formEl.setAttribute('aria-busy', 'true')
      if (sendBtn) {
        sendBtn.disabled = true
        sendBtn.textContent = msg.sending
      }
      setStatus(msg.sending)

      const ctrl = new AbortController()
      const timeout = window.setTimeout(() => ctrl.abort(), 15000)
      try {
        const res = await fetch(`${apiBase}/api/contact`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            ...normalise(values),
            website: String(data.get('website') ?? ''),
            turnstileToken: token,
          }),
          credentials: 'omit',
          signal: ctrl.signal,
        })
        let body: unknown = null
        try {
          body = await res.json()
        } catch {
          /* non-JSON response (proxy / network error page) */
        }
        const b = (body ?? {}) as ApiResponse
        if (res.ok && b.ok) {
          formEl.reset()
          showErrors({})
          setStatus(msg.sent, 'ok')
        } else {
          handleError(res, b)
        }
      } catch {
        setStatus(msg.network, 'error')
      } finally {
        window.clearTimeout(timeout)
        resetWidget() // tokens are single-use
        sending = false
        formEl.removeAttribute('aria-busy')
        if (sendBtn) {
          sendBtn.disabled = cooldownTimer !== 0
          sendBtn.textContent = msg.send
        }
      }
    })
  }

  return {
    enter({ reduced }) {
      setMotion(el, !reduced)
      if (clock) {
        clock.hidden = false
        tick()
        window.clearInterval(clockTimer)
        clockTimer = window.setInterval(tick, 5000)
      }
      if (formEl && siteKey) void mountTurnstile()
    },
    leave() {
      window.clearInterval(clockTimer)
      window.clearTimeout(toastTimer)
      clockTimer = 0
      toastTimer = 0
      toast?.classList.remove('is-on')
      if (toast) toast.textContent = ''
      setMotion(el, false)
    },
  }
}
