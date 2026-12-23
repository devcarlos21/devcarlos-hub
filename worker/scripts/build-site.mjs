#!/usr/bin/env node
/**
 * Builds the static site (repo root, Vite) for deployment with this Worker and
 * copies the security headers into dist/. Run by `pnpm run build:site` and by
 * wrangler's [build] step, so a deploy can never ship without _headers.
 *
 * Fails fast when a required build-time variable is missing: without them the
 * contact form stays hidden (no Turnstile key) and og:image/canonical URLs are
 * relative (no SITE_URL).
 *
 * Values come from the process environment, falling back to the repo-root
 * .env files Vite would read in production mode (process env wins, like Vite).
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';

const WORKER_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT_DIR = resolve(WORKER_DIR, '..');

export const REQUIRED = {
  SITE_URL: 'absolute public origin, e.g. https://example.com (canonical + og:image URLs)',
  VITE_TURNSTILE_SITE_KEY: 'public Turnstile site key (without it the contact form is hidden)',
};

const DOTENV_FILES = ['.env', '.env.local', '.env.production', '.env.production.local'];

const readRootDotenv = (file) => {
  const path = join(ROOT_DIR, file);
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
};

/** Merge repo-root .env files (later wins), then the real environment on top. */
export function collectEnv(processEnv, readDotenv = readRootDotenv) {
  const merged = {};
  for (const file of DOTENV_FILES) {
    const text = readDotenv(file);
    if (text !== null) Object.assign(merged, parseEnv(text));
  }
  for (const key of Object.keys(REQUIRED)) {
    if (processEnv[key] !== undefined && processEnv[key] !== '') merged[key] = processEnv[key];
  }
  return merged;
}

/** Returns a list of human-readable problems; empty when everything is fine. */
export function checkSiteEnv(env) {
  const problems = [];
  for (const [key, help] of Object.entries(REQUIRED)) {
    if (!env[key] || !env[key].trim()) problems.push(`${key} is missing — ${help}`);
  }
  if (env.SITE_URL?.trim()) {
    let url = null;
    try {
      url = new URL(env.SITE_URL.trim());
    } catch {
      /* reported below */
    }
    if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:')) {
      problems.push(`SITE_URL must be an absolute http(s) URL, got "${env.SITE_URL}"`);
    }
  }
  return problems;
}

function main() {
  const env = collectEnv(process.env);
  const problems = checkSiteEnv(env);
  if (problems.length > 0) {
    console.error('\n✖ build:site aborted — required build variables are missing or invalid:\n');
    for (const p of problems) console.error(`  • ${p}`);
    console.error(
      '\nExport them in the shell / CI, or put them in the repo-root .env.production, e.g.\n' +
        '  SITE_URL=https://example.com VITE_TURNSTILE_SITE_KEY=0x4AAAA... pnpm run build:site\n',
    );
    process.exit(1);
  }

  const result = spawnSync('pnpm', ['run', 'build'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    env: {
      ...process.env,
      SITE_URL: env.SITE_URL.trim(),
      VITE_TURNSTILE_SITE_KEY: env.VITE_TURNSTILE_SITE_KEY.trim(),
    },
  });
  if (result.error) {
    console.error(`✖ build:site could not start the root build: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);

  copyFileSync(join(WORKER_DIR, 'config', '_headers'), join(ROOT_DIR, 'dist', '_headers'));
  console.log('✔ build:site — dist/ built and dist/_headers installed');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
