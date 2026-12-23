import { describe, expect, it } from 'vitest';
import { SITEVERIFY_URL, verifyTurnstile } from '../src/turnstile';
import { mockSiteverify, turnstileOk } from './helpers';

const base = { secret: 's3cret', token: 'tok', remoteIp: '203.0.113.7', allowedHostnames: ['example.test'] };

describe('verifyTurnstile', () => {
  it('posts secret, token and remoteip to siteverify', async () => {
    const fetchMock = mockSiteverify(turnstileOk);
    await expect(verifyTurnstile(base)).resolves.toEqual({ ok: true });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe(SITEVERIFY_URL);
    expect(init?.method).toBe('POST');
    const form = init?.body as URLSearchParams;
    expect(Object.fromEntries(form)).toEqual({ secret: 's3cret', response: 'tok', remoteip: '203.0.113.7' });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('omits remoteip when unknown', async () => {
    const fetchMock = mockSiteverify(turnstileOk);
    await verifyTurnstile({ ...base, remoteIp: null });
    expect((fetchMock.mock.calls[0]![1]?.body as URLSearchParams).has('remoteip')).toBe(false);
  });

  it('rejects a failed token as invalid', async () => {
    mockSiteverify({ success: false, 'error-codes': ['timeout-or-duplicate'] });
    await expect(verifyTurnstile(base)).resolves.toEqual({
      ok: false,
      reason: 'invalid',
      detail: ['timeout-or-duplicate'],
    });
  });

  it('treats Cloudflare internal-error as unavailable', async () => {
    mockSiteverify({ success: false, 'error-codes': ['internal-error'] });
    await expect(verifyTurnstile(base)).resolves.toMatchObject({ ok: false, reason: 'unavailable' });
  });

  it('rejects tokens minted for another action', async () => {
    mockSiteverify({ ...turnstileOk, action: 'login' });
    await expect(verifyTurnstile(base)).resolves.toMatchObject({ reason: 'invalid', detail: ['action_mismatch'] });
  });

  it('rejects tokens minted on another hostname', async () => {
    mockSiteverify({ ...turnstileOk, hostname: 'evil.example' });
    await expect(verifyTurnstile(base)).resolves.toMatchObject({ reason: 'invalid', detail: ['hostname_mismatch'] });
  });

  it('fails closed (unavailable) on network errors and non-2xx', async () => {
    mockSiteverify(new TypeError('network down'));
    await expect(verifyTurnstile(base)).resolves.toMatchObject({ ok: false, reason: 'unavailable' });

    mockSiteverify({}, 500);
    await expect(verifyTurnstile(base)).resolves.toEqual({ ok: false, reason: 'unavailable', detail: ['http_500'] });
  });
});
