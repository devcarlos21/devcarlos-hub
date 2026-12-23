// Contact payload rules - a 1:1 mirror of worker/src/validation.ts (server is authoritative).
// Pure module: used by the renderer (maxlength) and by the browser enhancer (validation).

export const LIMITS = {
  name: { min: 2, max: 100 },
  email: { max: 254 },
  message: { min: 10, max: 5000 },
} as const

export type FieldName = 'name' | 'email' | 'message'
export type FieldCode = 'required' | 'invalid' | 'too_short' | 'too_long'

// Same as the Worker: ASCII local part, LDH labels (no underscore), alpha TLD of 2-63.
const EMAIL_RE =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/

// C0/C1 controls, DEL, bidi marks U+200E/200F, U+2028-202E (separators + bidi embeddings/overrides)
// and bidi isolates U+2066-2069: identical to the Worker.
const CONTROL_RE = /[\u0000-\u001F\u007F-\u009F\u200E\u200F\u2028-\u202E\u2066-\u2069]/
// Same, but allowing \t and \n in free text.
const CONTROL_EXCEPT_TAB_LF_RE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200E\u200F\u2028-\u202E\u2066-\u2069]/

/** Length in code points, like the Worker. */
const cpLength = (s: string): number => [...s].length

export interface ContactValues {
  name: string
  email: string
  message: string
}

/** Normalises exactly like the Worker before sending. */
export function normalise(v: ContactValues): ContactValues {
  return {
    name: v.name.trim().replace(/ {2,}/g, ' '),
    email: v.email.trim(),
    message: v.message.replace(/\r\n?/g, '\n').trim(),
  }
}

export function validate(raw: ContactValues): Partial<Record<FieldName, FieldCode>> {
  const out: Partial<Record<FieldName, FieldCode>> = {}
  const v = normalise(raw)

  // name: required check on trimmed value; control check on the raw value (before collapsing).
  if (!raw.name.trim()) out.name = 'required'
  else if (CONTROL_RE.test(raw.name)) out.name = 'invalid'
  else if (cpLength(v.name) < LIMITS.name.min) out.name = 'too_short'
  else if (cpLength(v.name) > LIMITS.name.max) out.name = 'too_long'

  if (!v.email) out.email = 'required'
  else if (v.email.length > LIMITS.email.max) out.email = 'too_long'
  else if (!EMAIL_RE.test(v.email) || v.email.includes('..')) out.email = 'invalid'

  if (!raw.message.trim()) out.message = 'required'
  else if (CONTROL_EXCEPT_TAB_LF_RE.test(v.message)) out.message = 'invalid'
  else if (cpLength(v.message) < LIMITS.message.min) out.message = 'too_short'
  else if (cpLength(v.message) > LIMITS.message.max) out.message = 'too_long'

  return out
}
