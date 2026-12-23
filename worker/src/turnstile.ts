/**
 * Server-side Turnstile verification (siteverify). Tokens are single-use and
 * expire after 300 s; the widget's client-side "success" is never trusted.
 */

export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const TURNSTILE_ACTION = 'contact';
const TIMEOUT_MS = 5000;

interface SiteverifyResponse {
  success: boolean;
  'error-codes'?: string[];
  hostname?: string;
  action?: string;
}

export type TurnstileResult =
  | { ok: true }
  /** invalid: the token was rejected → client error. unavailable: we could not ask → fail closed, 503. */
  | { ok: false; reason: 'invalid' | 'unavailable'; detail: string[] };

export interface VerifyOptions {
  secret: string;
  token: string;
  remoteIp: string | null;
  allowedHostnames: string[];
  fetchImpl?: typeof fetch;
}

export async function verifyTurnstile(opts: VerifyOptions): Promise<TurnstileResult> {
  const form = new URLSearchParams({ secret: opts.secret, response: opts.token });
  if (opts.remoteIp) form.set('remoteip', opts.remoteIp);

  let data: SiteverifyResponse;
  try {
    const res = await (opts.fetchImpl ?? fetch)(SITEVERIFY_URL, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return { ok: false, reason: 'unavailable', detail: [`http_${res.status}`] };
    data = (await res.json()) as SiteverifyResponse;
  } catch (err) {
    return { ok: false, reason: 'unavailable', detail: [err instanceof Error ? err.name : 'fetch_error'] };
  }

  if (data.success !== true) {
    const codes = data['error-codes'] ?? [];
    // internal-error is Cloudflare's side; anything else is a bad/expired/reused token.
    const reason = codes.includes('internal-error') ? 'unavailable' : 'invalid';
    return { ok: false, reason, detail: codes };
  }
  // Bind the token to this form and this site: a token minted elsewhere is useless here.
  if (data.action !== TURNSTILE_ACTION) {
    return { ok: false, reason: 'invalid', detail: ['action_mismatch'] };
  }
  if (!data.hostname || !opts.allowedHostnames.includes(data.hostname)) {
    return { ok: false, reason: 'invalid', detail: ['hostname_mismatch'] };
  }
  return { ok: true };
}
