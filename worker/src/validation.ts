/**
 * Contact payload validation. Dependency-free on purpose: four fields do not
 * justify shipping a schema library to the edge.
 */

export const LIMITS = {
  name: { min: 2, max: 100 },
  email: { max: 254 },
  message: { min: 10, max: 5000 },
  turnstileToken: { max: 2048 },
  /**
   * Hard cap on the raw request body, checked before JSON parsing. Sized for the
   * worst valid case: 5000 four-byte code points (~20 KB) + other fields + JSON.
   */
  bodyBytes: 24 * 1024,
} as const;

export interface ContactInput {
  name: string;
  email: string;
  message: string;
  turnstileToken: string;
}

/** Machine-readable per-field reason codes (stable API contract). */
export type FieldError = 'required' | 'invalid' | 'too_short' | 'too_long';

export type ValidationResult =
  | { ok: true; value: ContactInput }
  | { ok: false; fields: Partial<Record<keyof ContactInput, FieldError>> };

// Pragmatic address check (RFC 5321 lengths, ASCII). Deliverability is proven by replying.
const EMAIL_RE =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;

// Rejected everywhere: C0/C1 controls, DEL, line/paragraph separators, and bidi
// controls (LRM/RLM U+200E-200F, embeddings/overrides U+202A-202E, isolates
// U+2066-2069), which can visually spoof the subject/name ("Trojan Source").
const CONTROL_RE = /[\u0000-\u001F\u007F-\u009F\u200E\u200F\u2028-\u202E\u2066-\u2069]/;
// Same, but allowing \t and \n in free text.
const CONTROL_EXCEPT_TAB_LF_RE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200E\u200F\u2028-\u202E\u2066-\u2069]/;

const length = (s: string): number => [...s].length; // code points, not UTF-16 units

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** True when the hidden `website` field was filled in, i.e. almost certainly a bot. */
export function isHoneypotTriggered(body: unknown): boolean {
  if (!isRecord(body)) return false;
  const v = body.website;
  return v !== undefined && v !== null && v !== '';
}

export function validateContact(body: unknown): ValidationResult {
  if (!isRecord(body)) {
    return { ok: false, fields: { name: 'required', email: 'required', message: 'required', turnstileToken: 'required' } };
  }
  const fields: Partial<Record<keyof ContactInput, FieldError>> = {};

  const str = (key: keyof ContactInput): string | null => {
    const v = body[key];
    if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) {
      fields[key] = 'required';
      return null;
    }
    if (typeof v !== 'string') {
      fields[key] = 'invalid';
      return null;
    }
    return v;
  };

  // name: single line, no control characters (checked before collapsing spaces,
  // so "Eve\r\nBcc: …" is rejected rather than silently flattened).
  let name = str('name');
  if (name !== null) {
    const hasControl = CONTROL_RE.test(name);
    name = name.trim().replace(/ {2,}/g, ' ');
    if (hasControl) fields.name = 'invalid';
    else if (length(name) < LIMITS.name.min) fields.name = 'too_short';
    else if (length(name) > LIMITS.name.max) fields.name = 'too_long';
  }

  // email: ends up in the Reply-To header, so it must be strictly a bare address.
  let email = str('email');
  if (email !== null) {
    email = email.trim();
    if (email.length > LIMITS.email.max) fields.email = 'too_long';
    else if (!EMAIL_RE.test(email) || email.includes('..')) fields.email = 'invalid';
  }

  // message: multi-line free text; normalise newlines, reject other control chars.
  let message = str('message');
  if (message !== null) {
    message = message.replace(/\r\n?/g, '\n').trim();
    if (CONTROL_EXCEPT_TAB_LF_RE.test(message)) fields.message = 'invalid';
    else if (length(message) < LIMITS.message.min) fields.message = 'too_short';
    else if (length(message) > LIMITS.message.max) fields.message = 'too_long';
  }

  const token = str('turnstileToken');
  if (token !== null && (token.length > LIMITS.turnstileToken.max || CONTROL_RE.test(token))) {
    fields.turnstileToken = 'invalid';
  }

  if (Object.keys(fields).length > 0) return { ok: false, fields };
  return { ok: true, value: { name: name!, email: email!, message: message!, turnstileToken: token! } };
}
