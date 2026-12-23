import { vi } from 'vitest';
import type { Env } from '../src/env';

export const ORIGIN = 'https://example.test';

export function makeEnv(overrides: Partial<Env> = {}) {
  const limit = vi.fn(async (_opts: RateLimitOptions) => ({ success: true }));
  const send = vi.fn(async (_msg: unknown) => ({ messageId: '<test@example.test>' }));
  const env: Env = {
    CONTACT_RATE_LIMITER: { limit } as RateLimit,
    CONTACT_EMAIL: { send } as unknown as SendEmail,
    TURNSTILE_SECRET_KEY: 'test-secret',
    ALLOWED_ORIGINS: `${ORIGIN}, http://localhost:5173`,
    CONTACT_FROM: 'contacto@example.test',
    CONTACT_TO: 'owner@inbox.test',
    ENVIRONMENT: 'test',
    ...overrides,
  };
  return { env, limit, send };
}

export const validPayload = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  message: 'Hola Jane, me interesa colaborar en un proyecto con NestJS.',
  turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
  website: '',
};

export function contactRequest(
  body: unknown,
  { origin = ORIGIN, contentType = 'application/json', ip = '203.0.113.7' }: { origin?: string | null; contentType?: string; ip?: string } = {},
): Request {
  const headers = new Headers({ 'Content-Type': contentType, 'CF-Connecting-IP': ip });
  if (origin) headers.set('Origin', origin);
  return new Request(`${ORIGIN}/api/contact`, {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

/** Stubs global fetch with a canned Turnstile siteverify response. */
export function mockSiteverify(response: Record<string, unknown> | Error, status = 200) {
  const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
    if (response instanceof Error) throw response;
    return new Response(JSON.stringify(response), { status, headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export const turnstileOk = { success: true, hostname: 'example.test', action: 'contact', 'error-codes': [] };
