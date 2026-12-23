import { describe, expect, it, vi } from 'vitest';
import worker, { handleRequest } from '../src/index';
import { contactRequest, makeEnv, mockSiteverify, ORIGIN, turnstileOk, validPayload } from './helpers';

const get = (path: string, init: RequestInit = {}) => new Request(`${ORIGIN}${path}`, init);

async function body(res: Response) {
  return (await res.json()) as Record<string, any>;
}

describe('routing & hardening', () => {
  it('GET /api/health → 200 with security headers and no caching', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(get('/api/health', { headers: { 'CF-Ray': 'ray-123' } }), env);
    expect(res.status).toBe(200);
    expect(await body(res)).toEqual({ ok: true, requestId: 'ray-123', status: 'ok' });
    expect(res.headers.get('Content-Type')).toBe('application/json; charset=utf-8');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
    expect(res.headers.get('Strict-Transport-Security')).toContain('max-age=');
    expect(res.headers.get('X-Request-Id')).toBe('ray-123');
  });

  it('HEAD /api/health → 200 without body', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(get('/api/health', { method: 'HEAD' }), env);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('');
  });

  it('GET /api/status → build metadata', async () => {
    const { env } = makeEnv({ BUILD_VERSION: '1.0.0', BUILD_COMMIT: 'abc1234', BUILD_TIME: '2026-11-08T00:00:00Z' });
    const req = get('/api/status') as Request<unknown, IncomingRequestCfProperties>;
    const res = await worker.fetch(req, env);
    expect(await body(res)).toMatchObject({
      ok: true,
      service: 'la-torre-api',
      environment: 'test',
      version: '1.0.0',
      commit: 'abc1234',
      builtAt: '2026-11-08T00:00:00Z',
    });
  });

  it('unknown API route → 404 structured error', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(get('/api/nope'), env);
    expect(res.status).toBe(404);
    expect(await body(res)).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
  });

  it('wrong method → 405 with Allow header', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(get('/api/contact'), env);
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('POST, OPTIONS');
    expect(await body(res)).toMatchObject({ error: { code: 'METHOD_NOT_ALLOWED' } });
  });

  it('non-API paths are delegated to static assets', async () => {
    const assets = { fetch: vi.fn(async () => new Response('<html>')) };
    const { env } = makeEnv({ ASSETS: assets as unknown as Fetcher });
    const res = await handleRequest(get('/'), env);
    expect(await res.text()).toBe('<html>');
    expect(assets.fetch).toHaveBeenCalledOnce();
  });

  it('unexpected exceptions → generic 500, no stack or message leaked', async () => {
    const assets = { fetch: vi.fn(async () => { throw new Error('secret internal detail at /src/x.ts:42'); }) };
    const { env } = makeEnv({ ASSETS: assets as unknown as Fetcher });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await handleRequest(get('/'), env);
    const text = await res.text();
    expect(res.status).toBe(500);
    expect(JSON.parse(text)).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(text).not.toContain('secret internal detail');
    expect(text).not.toContain('.ts');
    expect(spy).toHaveBeenCalled(); // but it is logged server-side
  });
});

describe('CORS', () => {
  it('echoes an allowed origin, never "*"', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(get('/api/health', { headers: { Origin: 'http://localhost:5173' } }), env);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');
    expect(res.headers.get('Vary')).toBe('Origin');
  });

  it('omits CORS headers for a foreign origin', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(get('/api/health', { headers: { Origin: 'https://evil.example' } }), env);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it('preflight from allowed origin → 204', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(get('/api/contact', { method: 'OPTIONS', headers: { Origin: ORIGIN } }), env);
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Methods')).toBe('POST');
    expect(res.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type');
  });

  it('preflight from foreign origin → 403', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(
      get('/api/contact', { method: 'OPTIONS', headers: { Origin: 'https://example.test.evil.example' } }),
      env,
    );
    expect(res.status).toBe(403);
  });
});

describe('POST /api/contact', () => {
  it('happy path: verifies Turnstile, sends one email, returns 200', async () => {
    const fetchMock = mockSiteverify(turnstileOk);
    const { env, limit, send } = makeEnv();
    const res = await handleRequest(contactRequest(validPayload), env);

    expect(res.status).toBe(200);
    expect(await body(res)).toEqual({ ok: true, requestId: expect.any(String) });
    expect(limit).toHaveBeenCalledWith({ key: 'contact:203.0.113.7' });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]![0]).toMatchObject({
      to: 'owner@inbox.test',
      replyTo: { email: 'ada@example.com' },
      subject: '[Portafolio] Mensaje de Ada Lovelace',
    });
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
  });

  it('missing or foreign Origin → 403 FORBIDDEN_ORIGIN, nothing else runs', async () => {
    const { env, limit, send } = makeEnv();
    for (const origin of [null, 'https://evil.example']) {
      const res = await handleRequest(contactRequest(validPayload, { origin }), env);
      expect(res.status).toBe(403);
      expect(await body(res)).toMatchObject({ error: { code: 'FORBIDDEN_ORIGIN' } });
    }
    expect(limit).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('non-JSON content type → 415', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(contactRequest('name=x', { contentType: 'application/x-www-form-urlencoded' }), env);
    expect(res.status).toBe(415);
    expect(await body(res)).toMatchObject({ error: { code: 'UNSUPPORTED_MEDIA_TYPE' } });
  });

  it('rate limited → 429 with Retry-After, before parsing or Turnstile', async () => {
    const fetchMock = mockSiteverify(turnstileOk);
    const { env, limit, send } = makeEnv();
    limit.mockResolvedValueOnce({ success: false });
    const res = await handleRequest(contactRequest(validPayload), env);
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('60');
    expect(await body(res)).toMatchObject({ error: { code: 'RATE_LIMITED' } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('rate limiter outage fails open (Turnstile still enforced)', async () => {
    mockSiteverify(turnstileOk);
    const { env, limit } = makeEnv();
    limit.mockRejectedValueOnce(new Error('binding down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await handleRequest(contactRequest(validPayload), env);
    expect(res.status).toBe(200);
  });

  it('oversized body (> 24 KiB) → 413', async () => {
    const { env, send } = makeEnv();
    const res = await handleRequest(contactRequest({ ...validPayload, message: 'x'.repeat(30_000) }), env);
    expect(res.status).toBe(413);
    expect(await body(res)).toMatchObject({ error: { code: 'PAYLOAD_TOO_LARGE' } });
    expect(send).not.toHaveBeenCalled();
  });

  it('accepts the largest valid input: 5000 four-byte emoji + max-length other fields', async () => {
    mockSiteverify(turnstileOk);
    const { env, send } = makeEnv();
    const payload = {
      ...validPayload,
      name: '😀'.repeat(100),
      message: '😀'.repeat(5000),
      turnstileToken: 't'.repeat(2048),
    };
    const req = contactRequest(payload);
    expect(new TextEncoder().encode(JSON.stringify(payload)).byteLength).toBeGreaterThan(16 * 1024);
    const res = await handleRequest(req, env);
    expect(res.status).toBe(200);
    expect(send).toHaveBeenCalledOnce();
  });

  it('bidi control characters in name → 422, nothing sent', async () => {
    mockSiteverify(turnstileOk);
    const { env, send } = makeEnv();
    const res = await handleRequest(contactRequest({ ...validPayload, name: 'Ada \u202Egnp.exe' }), env);
    expect(res.status).toBe(422);
    expect(await body(res)).toMatchObject({ error: { code: 'VALIDATION_ERROR', fields: { name: 'invalid' } } });
    expect(send).not.toHaveBeenCalled();
  });

  it('malformed JSON → 400', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(contactRequest('{"name": '), env);
    expect(res.status).toBe(400);
    expect(await body(res)).toMatchObject({ error: { code: 'BAD_REQUEST' } });
  });

  it('honeypot filled → fake 200, no Turnstile call, no email', async () => {
    const fetchMock = mockSiteverify(turnstileOk);
    const { env, send } = makeEnv();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await handleRequest(contactRequest({ ...validPayload, website: 'https://spam.example' }), env);
    expect(res.status).toBe(200);
    expect(await body(res)).toMatchObject({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('invalid fields → 422 with per-field codes', async () => {
    const { env } = makeEnv();
    const res = await handleRequest(contactRequest({ ...validPayload, email: 'nope', message: 'hi' }), env);
    expect(res.status).toBe(422);
    expect(await body(res)).toEqual({
      ok: false,
      requestId: expect.any(String),
      error: {
        code: 'VALIDATION_ERROR',
        message: expect.any(String),
        fields: { email: 'invalid', message: 'too_short' },
      },
    });
  });

  it('Turnstile rejection → 403 TURNSTILE_FAILED, no email', async () => {
    mockSiteverify({ success: false, 'error-codes': ['invalid-input-response'] });
    const { env, send } = makeEnv();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await handleRequest(contactRequest(validPayload), env);
    expect(res.status).toBe(403);
    expect(await body(res)).toMatchObject({ error: { code: 'TURNSTILE_FAILED' } });
    expect(send).not.toHaveBeenCalled();
  });

  it('Turnstile unreachable → 503 (fail closed)', async () => {
    mockSiteverify(new TypeError('fetch failed'));
    const { env, send } = makeEnv();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await handleRequest(contactRequest(validPayload), env);
    expect(res.status).toBe(503);
    expect(send).not.toHaveBeenCalled();
  });

  it('uses TURNSTILE_ALLOWED_HOSTNAMES override when set', async () => {
    mockSiteverify({ ...turnstileOk, hostname: 'localhost' });
    const { env } = makeEnv({ TURNSTILE_ALLOWED_HOSTNAMES: 'localhost' });
    const res = await handleRequest(contactRequest(validPayload), env);
    expect(res.status).toBe(200);
  });

  it('missing Turnstile secret → 500 without revealing why', async () => {
    const { env } = makeEnv({ TURNSTILE_SECRET_KEY: '' });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await handleRequest(contactRequest(validPayload), env);
    const text = await res.text();
    expect(res.status).toBe(500);
    expect(text).not.toContain('TURNSTILE');
  });

  it('email delivery failure → 503 SERVICE_UNAVAILABLE', async () => {
    mockSiteverify(turnstileOk);
    const { env, send } = makeEnv();
    send.mockRejectedValueOnce(new Error('destination not verified'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await handleRequest(contactRequest(validPayload), env);
    const text = await res.text();
    expect(res.status).toBe(503);
    expect(JSON.parse(text)).toMatchObject({ error: { code: 'SERVICE_UNAVAILABLE' } });
    expect(text).not.toContain('destination');
  });
});
