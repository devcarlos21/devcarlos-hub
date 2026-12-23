/**
 * HTTP helpers: JSON responses with hardened headers, the error catalogue,
 * CORS against an explicit allowlist, and structured logging.
 */

export type ErrorCode =
  | 'BAD_REQUEST'
  | 'FORBIDDEN_ORIGIN'
  | 'NOT_FOUND'
  | 'METHOD_NOT_ALLOWED'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'VALIDATION_ERROR'
  | 'TURNSTILE_FAILED'
  | 'RATE_LIMITED'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

const ERRORS: Record<ErrorCode, { status: number; message: string }> = {
  BAD_REQUEST: { status: 400, message: 'La solicitud no es válida.' },
  FORBIDDEN_ORIGIN: { status: 403, message: 'Origen no permitido.' },
  TURNSTILE_FAILED: { status: 403, message: 'No pudimos verificar que eres humano. Recarga e intenta de nuevo.' },
  NOT_FOUND: { status: 404, message: 'Recurso no encontrado.' },
  METHOD_NOT_ALLOWED: { status: 405, message: 'Método no permitido.' },
  PAYLOAD_TOO_LARGE: { status: 413, message: 'El mensaje es demasiado grande.' },
  UNSUPPORTED_MEDIA_TYPE: { status: 415, message: 'Content-Type debe ser application/json.' },
  VALIDATION_ERROR: { status: 422, message: 'Revisa los campos marcados.' },
  RATE_LIMITED: { status: 429, message: 'Demasiadas solicitudes. Intenta de nuevo en un minuto.' },
  INTERNAL_ERROR: { status: 500, message: 'Error interno. Intenta más tarde.' },
  SERVICE_UNAVAILABLE: { status: 503, message: 'Servicio no disponible temporalmente. Intenta más tarde.' },
};

/** Headers applied to every API response. The API never serves HTML, so the CSP is maximal. */
const API_SECURITY_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

export interface RequestContext {
  requestId: string;
  /** Allowed Origin echoed back for CORS, or null if absent / not allowed. */
  corsOrigin: string | null;
}

export function json(
  ctx: RequestContext,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): Response {
  const headers = new Headers(API_SECURITY_HEADERS);
  headers.set('X-Request-Id', ctx.requestId);
  applyCors(headers, ctx.corsOrigin);
  for (const [k, v] of Object.entries(extraHeaders)) headers.set(k, v);
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

export function ok(ctx: RequestContext, data: Record<string, unknown> = {}): Response {
  return json(ctx, 200, { ok: true, requestId: ctx.requestId, ...data });
}

export function error(
  ctx: RequestContext,
  code: ErrorCode,
  opts: { fields?: Record<string, string>; headers?: Record<string, string> } = {},
): Response {
  const { status, message } = ERRORS[code];
  const body: Record<string, unknown> = { code, message };
  if (opts.fields) body.fields = opts.fields;
  return json(ctx, status, { ok: false, requestId: ctx.requestId, error: body }, opts.headers);
}

// ---------------------------------------------------------------- CORS

export function parseList(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Exact-match origin check (no wildcards, no suffix matching). */
export function resolveCorsOrigin(origin: string | null, allowed: string[]): string | null {
  if (!origin) return null;
  return allowed.includes(origin) ? origin : null;
}

function applyCors(headers: Headers, origin: string | null): void {
  headers.set('Vary', 'Origin');
  if (!origin) return;
  headers.set('Access-Control-Allow-Origin', origin);
  headers.set('Access-Control-Expose-Headers', 'X-Request-Id, Retry-After');
}

export function preflight(ctx: RequestContext, methods: string): Response {
  return json(ctx, 204, null, {
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600',
  });
}

// ---------------------------------------------------------------- body

export class BodyTooLargeError extends Error {}

/** Reads the body as UTF-8 text, aborting as soon as it exceeds maxBytes. */
export async function readBodyLimited(request: Request, maxBytes: number): Promise<string> {
  const declared = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declared) && declared > maxBytes) throw new BodyTooLargeError();
  if (!request.body) return '';

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new BodyTooLargeError();
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes);
}

// ---------------------------------------------------------------- logging

type LogLevel = 'info' | 'warn' | 'error';

/** One JSON object per line; picked up by Workers Logs. Never log message bodies or emails. */
export function log(level: LogLevel, event: string, fields: Record<string, unknown> = {}): void {
  const line = JSON.stringify({ level, event, ...fields });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}
