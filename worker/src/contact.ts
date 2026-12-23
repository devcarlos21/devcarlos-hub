/**
 * POST /api/contact
 *
 * Pipeline, cheapest checks first so abuse is rejected before it costs anything:
 *   origin → content-type → rate limit → size cap → JSON → honeypot
 *   → validation → Turnstile → send email
 */
import type { Env } from './env';
import { BodyTooLargeError, error, log, ok, parseList, readBodyLimited, type RequestContext } from './http';
import { buildContactEmail } from './mail';
import { verifyTurnstile } from './turnstile';
import { LIMITS, isHoneypotTriggered, validateContact } from './validation';

export async function handleContact(request: Request, env: Env, ctx: RequestContext): Promise<Response> {
  const { requestId } = ctx;

  // 1. Browser-only endpoint: Origin must be present and on the allowlist.
  if (!ctx.corsOrigin) {
    log('warn', 'contact.forbidden_origin', { requestId, origin: request.headers.get('Origin') });
    return error(ctx, 'FORBIDDEN_ORIGIN');
  }

  // 2. JSON only (also forces a CORS preflight for cross-origin callers).
  const contentType = request.headers.get('Content-Type') ?? '';
  if (!/^application\/json\s*(;|$)/i.test(contentType)) {
    return error(ctx, 'UNSUPPORTED_MEDIA_TYPE');
  }

  // 3. Per-IP rate limit. Fails open if the binding errors: Turnstile + WAF still stand.
  const ip = request.headers.get('CF-Connecting-IP');
  try {
    const { success } = await env.CONTACT_RATE_LIMITER.limit({ key: `contact:${ip ?? 'unknown'}` });
    if (!success) {
      log('warn', 'contact.rate_limited', { requestId });
      return error(ctx, 'RATE_LIMITED', { headers: { 'Retry-After': '60' } });
    }
  } catch (err) {
    log('error', 'contact.rate_limiter_error', { requestId, error: String(err) });
  }

  // 4. Bounded read + parse.
  let body: unknown;
  try {
    body = JSON.parse(await readBodyLimited(request, LIMITS.bodyBytes));
  } catch (err) {
    if (err instanceof BodyTooLargeError) return error(ctx, 'PAYLOAD_TOO_LARGE');
    return error(ctx, 'BAD_REQUEST');
  }

  // 5. Honeypot: pretend success so bots learn nothing.
  if (isHoneypotTriggered(body)) {
    log('warn', 'contact.honeypot', { requestId });
    return ok(ctx);
  }

  // 6. Schema.
  const result = validateContact(body);
  if (!result.ok) return error(ctx, 'VALIDATION_ERROR', { fields: result.fields });
  const input = result.value;

  // 7. Turnstile (fail closed).
  if (!env.TURNSTILE_SECRET_KEY) {
    log('error', 'contact.misconfigured', { requestId, missing: 'TURNSTILE_SECRET_KEY' });
    return error(ctx, 'INTERNAL_ERROR');
  }
  const allowedHostnames = env.TURNSTILE_ALLOWED_HOSTNAMES
    ? parseList(env.TURNSTILE_ALLOWED_HOSTNAMES)
    : parseList(env.ALLOWED_ORIGINS).map((o) => new URL(o).hostname);
  const turnstile = await verifyTurnstile({
    secret: env.TURNSTILE_SECRET_KEY,
    token: input.turnstileToken,
    remoteIp: ip,
    allowedHostnames,
  });
  if (!turnstile.ok) {
    log('warn', 'contact.turnstile_rejected', { requestId, reason: turnstile.reason, detail: turnstile.detail });
    return turnstile.reason === 'invalid' ? error(ctx, 'TURNSTILE_FAILED') : error(ctx, 'SERVICE_UNAVAILABLE');
  }

  // 8. Deliver.
  const country = (request.cf?.country as string | undefined) ?? null;
  const message = buildContactEmail(
    input,
    { requestId, country, receivedAt: new Date() },
    { from: env.CONTACT_FROM, to: env.CONTACT_TO },
  );
  try {
    await env.CONTACT_EMAIL.send(message);
  } catch (err) {
    log('error', 'contact.send_failed', { requestId, error: err instanceof Error ? err.message : String(err) });
    return error(ctx, 'SERVICE_UNAVAILABLE');
  }

  log('info', 'contact.sent', { requestId, country });
  return ok(ctx);
}
