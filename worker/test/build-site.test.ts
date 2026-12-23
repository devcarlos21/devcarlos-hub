import { describe, expect, it } from 'vitest';
import { checkSiteEnv, collectEnv } from '../scripts/build-site.mjs';

const ok = { SITE_URL: 'https://example.com', VITE_TURNSTILE_SITE_KEY: '0x4AAAAAAA' };

describe('build-site env checks', () => {
  it('passes when both variables are set', () => {
    expect(checkSiteEnv(ok)).toEqual([]);
  });

  it.each(['SITE_URL', 'VITE_TURNSTILE_SITE_KEY'] as const)('fails fast when %s is missing or blank', (key) => {
    for (const value of [undefined, '', '   ']) {
      const problems = checkSiteEnv({ ...ok, [key]: value });
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain(`${key} is missing`);
    }
  });

  it('rejects a SITE_URL that is not an absolute http(s) URL', () => {
    expect(checkSiteEnv({ ...ok, SITE_URL: 'example.com' })[0]).toContain('absolute http(s) URL');
    expect(checkSiteEnv({ ...ok, SITE_URL: 'ftp://example.com' })[0]).toContain('absolute http(s) URL');
  });

  it('reads root .env files and lets the real environment win', () => {
    const files: Record<string, string> = {
      '.env': 'SITE_URL=https://from-dotenv.dev\nVITE_TURNSTILE_SITE_KEY=dotenv-key\n',
      '.env.production': 'VITE_TURNSTILE_SITE_KEY=prod-key\n',
    };
    const read = (file: string) => files[file] ?? null;
    expect(collectEnv({}, read)).toMatchObject({ SITE_URL: 'https://from-dotenv.dev', VITE_TURNSTILE_SITE_KEY: 'prod-key' });
    expect(collectEnv({ SITE_URL: 'https://from-shell.dev' }, read)).toMatchObject({ SITE_URL: 'https://from-shell.dev' });
    expect(collectEnv({}, () => null)).toEqual({});
  });
});
