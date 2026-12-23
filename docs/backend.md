# Backend — edge API and hosting

Small on purpose: one Cloudflare Worker serves the static Vite build **and** a
three-endpoint JSON API. No database, no servers, no third-party email vendor,
$0 on the Workers Free plan. Code lives in [`worker/`](../worker).

```
Browser ──HTTPS──▶ Cloudflare edge (zone: WAF · rate-limit rule · Bot Fight)
                     │
                     ├─ /assets/*, /, /index.html …  → Workers Static Assets (free, Worker NOT invoked)
                     │                                 + headers from _headers (CSP, HSTS…)
                     │
                     └─ /api/*  → Worker (src/index.ts)
                                   ├─ GET  /api/health
                                   ├─ GET  /api/status
                                   └─ POST /api/contact
                                        ├─ Rate Limiting binding (per IP)
                                        ├─ Turnstile siteverify (fetch)
                                        └─ send_email binding → Email Routing → the owner's inbox
```

## 1. Decisions

| Topic | Choice | Why |
|---|---|---|
| Hosting | **Workers Static Assets** (one Worker, `[assets]` → `../dist`) | Cloudflare's recommended path for new projects (new features land in Workers, not Pages). One deploy, one origin ⇒ the form calls `/api/contact` same-origin, no CORS in production. Static requests are free and unlimited and never execute code. `run_worker_first = ["/api/*"]` keeps the Worker off the static path. |
| Email | **Cloudflare Email Routing `send_email` binding** (not Resend) | No API key to store, leak or rotate. The binding is **locked in config** to one verified destination (`destination_address`) and one sender (`allowed_sender_addresses`), so even a compromised Worker cannot be turned into a spam relay. Free, SPF/DKIM handled by Cloudflare, uses the structured builder (no hand-rolled MIME). Trade-off: domain must be on Cloudflare with Email Routing on, and it can only send to verified addresses — which is exactly the use case. If you ever need to email *visitors* (auto-replies), swap `mail.ts` for a Resend `fetch` with `RESEND_API_KEY` as a secret; nothing else changes. |
| Rate limit | **Workers Rate Limiting binding**, 5 req / 60 s per IP, **plus** a zone WAF rate-limiting rule | Binding is free and in-code (testable); it is per-colo and eventually consistent, so the WAF rule (Free plan includes one) is the hard edge limit. Defense in depth. |
| Bot defense | **Turnstile** (server-verified, action + hostname bound) **+ honeypot** | Turnstile stops automated abuse without CAPTCHAs; honeypot silently drops dumb bots before spending a siteverify call. |
| Validation | Hand-written (~100 LOC), no zod | Four fields; a schema lib would be most of the bundle. Field errors are stable machine codes. |
| Tests | Plain Vitest in Node with fakes for bindings and mocked `fetch` | Worker uses only web-standard APIs. Also smoke-tested in local `workerd` via `wrangler dev`. |
| Deps | 4 dev deps, exact pins, `minimumReleaseAge: 14 days`, only `esbuild`/`workerd` may run install scripts | Supply-chain hygiene. Zero runtime deps. |

## 2. Request pipeline — `POST /api/contact`

Cheapest checks first, so abuse is rejected before it costs anything:

1. **Origin** must be present and exactly match `ALLOWED_ORIGINS` → else `403 FORBIDDEN_ORIGIN` (CSRF / cross-site abuse).
2. **Content-Type** `application/json` → else `415`. (Also forces a CORS preflight for any cross-origin caller.)
3. **Rate limit** keyed on `CF-Connecting-IP` → `429` + `Retry-After: 60`. Fails *open* if the binding errors (Turnstile + WAF still stand); logged.
4. **Body** read with a hard 24 KiB cap while streaming → `413`; invalid UTF-8/JSON → `400`. (Sized for the worst *valid* payload: 5000 four-byte emoji ≈ 20 KB + max-length name/token + JSON.)
5. **Honeypot** `website` non-empty → fake `200 {ok:true}`, nothing sent, logged.
6. **Validation** → `422` with per-field codes.
7. **Turnstile** siteverify (5 s timeout) with `remoteip`; requires `success`, `action === "contact"` and `hostname` ∈ allowed hostnames → else `403 TURNSTILE_FAILED`. Network failure / Cloudflare `internal-error` → `503` (fail **closed**).
8. **Send** via binding; failure → `503`. Success → `200`.

## 3. Security headers

- **Static site** — `worker/config/_headers` (single source of truth, copied into `dist/` by `pnpm run build:site`; the frontend must **not** add its own `public/_headers`):
  - `Content-Security-Policy: default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests`
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains` (add `; preload` and submit to hstspreload.org only once every subdomain is HTTPS).
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/mic/geo/payment/usb off), `COOP: same-origin`, `CORP: same-origin`.
  - `/assets/*` → `Cache-Control: public, max-age=31536000, immutable` (Vite hashes filenames).
- **CSP implications for the frontend:** no inline `<script>`, no inline `on*=` handlers, no `eval`/`new Function`, no `style="…"` attributes or `<style>` blocks in HTML (Vite's extracted CSS files are fine; GSAP setting `el.style` from JS is fine — CSSOM is not restricted by CSP). If the build-time room renderer must emit inline `style` attributes (e.g. `style="--i:3"`), add `'unsafe-inline'` to **`style-src` only** — low risk, never to `script-src`. If fonts get self-hosted (recommended for privacy/perf), drop the two Google hosts.
- **Zone settings to keep CSP valid:** turn off *Email Address Obfuscation* and *Rocket Loader* (both inject inline scripts). If Cloudflare Web Analytics is enabled, add `https://static.cloudflareinsights.com` to `script-src` and `https://cloudflareinsights.com` to `connect-src`.
- **API responses** (set by the Worker): `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store`, `CSP: default-src 'none'; frame-ancestors 'none'; base-uri 'none'`, HSTS, nosniff, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, CORP/COOP same-origin, `X-Request-Id`.
- **CORS:** exact-match allowlist from `ALLOWED_ORIGINS`, origin echoed (never `*`), `Vary: Origin`, preflight allows only `Content-Type`, max-age 600 s. Same-origin in production, so it only matters for local dev.

## 4. Threat model (brief)

| Threat | Mitigation |
|---|---|
| Spam / bot floods on the form | Turnstile (server-side, action + hostname bound, single-use), honeypot, per-IP binding limit, zone WAF rate-limit rule, Bot Fight Mode. |
| Using the Worker as an open mail relay | Recipient is fixed in config (`destination_address`), sender fixed (`allowed_sender_addresses`); visitor input only reaches `replyTo`/subject/body. |
| Email header injection | Name/email reject all control chars incl. CR/LF/U+2028; email must match a strict bare-address regex; builder API encodes headers. |
| Visual spoofing of subject/name (bidi / "Trojan Source") | All fields reject bidi controls: U+200E/U+200F (LRM/RLM), U+202A–U+202E (embeddings/overrides), U+2066–U+2069 (isolates). Ordinary RTL text (Arabic, Hebrew) is still accepted. |
| Token replay / tokens farmed on another site | Turnstile tokens are single-use, 300 s TTL; `action` and `hostname` checked. |
| Cross-site POST (CSRF-style) | Origin allowlist required; JSON-only content type. |
| Large-payload / slowloris-style cost | Streaming read aborts at 24 KiB; Workers CPU limits. |
| Info leakage via errors | Catalogue of generic messages; stack/messages only in Workers Logs; `requestId` (= `CF-Ray`) correlates. Logs never contain message bodies or visitor emails. |
| Secret leakage | Only secret is `TURNSTILE_SECRET_KEY` (`wrangler secret put`); `.dev.vars` git-ignored; no secrets in `wrangler.toml`. |
| Bypassing zone WAF via `*.workers.dev` / preview URLs | `workers_dev = false`, `preview_urls = false`; served only on the custom domain. |
| XSS / clickjacking on the static site | Strict CSP (no inline script), `frame-ancestors 'none'`, `X-Frame-Options: DENY`. |
| Supply chain | Zero runtime deps; exact pins; 14-day minimum release age; install scripts allowlisted. |

Out of scope: DDoS (Cloudflare absorbs it), account takeover of the Cloudflare account (use hardware-key 2FA, scoped API tokens for CI).

## 5. API contract (for the frontend)

Base URL: same origin (`/api/...`). In local dev, run `wrangler dev` (port 8787) and proxy from Vite:

```ts
// vite.config.ts (frontend)
server: { proxy: { '/api': 'http://localhost:8787' } }
```

### Envelope

Every response is JSON. Success: `{ "ok": true, "requestId": string, ...data }`.
Error:

```json
{
  "ok": false,
  "requestId": "8f1b2c3d4e5f6789-MEX",
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Revisa los campos marcados.",
    "fields": { "email": "invalid", "message": "too_short" }
  }
}
```

`fields` appears only on `VALIDATION_ERROR`. `message` is user-safe Spanish copy, but the frontend should switch on `code` (and on `fields[*]`) to render its own copy. The `X-Request-Id` header mirrors `requestId`; show it in the generic-error toast for support.

### `POST /api/contact`

Headers: `Content-Type: application/json` (the browser adds `Origin`).

```ts
interface ContactRequest {
  name: string;           // 2–100 chars after trim, single line
  email: string;          // ≤254, plain ASCII address (user@domain.tld)
  message: string;        // 10–5000 chars after trim; newlines/tabs allowed
  turnstileToken: string; // from the Turnstile widget (≤2048)
  website: string;        // HONEYPOT — must be sent as "" (see below)
}
// Unknown extra fields are ignored. Total body ≤ 24 KiB.
// All fields reject control chars and bidi controls (U+200E/F, U+202A–202E, U+2066–2069) → "invalid".

type ContactSuccess = { ok: true; requestId: string };           // HTTP 200
```

| HTTP | `error.code` | When | Frontend action |
|---|---|---|---|
| 200 | — | Sent (or honeypot hit) | Success state; reset form + `turnstile.reset()` |
| 400 | `BAD_REQUEST` | Malformed JSON / bad UTF-8 | Generic error |
| 403 | `FORBIDDEN_ORIGIN` | Origin missing / not allowed | Generic error (config bug) |
| 403 | `TURNSTILE_FAILED` | Token invalid, expired, reused, wrong action/host | `turnstile.reset()`, ask to retry |
| 405 | `METHOD_NOT_ALLOWED` | Not POST | — |
| 413 | `PAYLOAD_TOO_LARGE` | Body > 24 KiB | "Mensaje demasiado largo" |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Not `application/json` | — |
| 422 | `VALIDATION_ERROR` | See `fields` | Mark fields; codes: `required` · `invalid` · `too_short` · `too_long` (keys: `name`, `email`, `message`, `turnstileToken`) |
| 429 | `RATE_LIMITED` | > 5 / min per IP | Disable submit for `Retry-After` seconds (60) |
| 500 | `INTERNAL_ERROR` | Bug / misconfiguration | Generic error + `requestId`; offer the mailto link |
| 503 | `SERVICE_UNAVAILABLE` | Turnstile or email delivery down | "Intenta más tarde" + mailto link |

Validate client-side with the same limits for UX, but the server is authoritative.

### `GET /api/health`

`200 { "ok": true, "requestId": "…", "status": "ok" }` (also `HEAD`).

### `GET /api/status`

`200 { "ok": true, "requestId": "…", "service": "la-torre-api", "environment": "production", "version": "1.0.0", "commit": "abc1234" | null, "builtAt": "2026-11-08T00:00:00Z" | null }`

### Turnstile integration (frontend)

- Env var (public, build-time): **`VITE_TURNSTILE_SITE_KEY`** → `import.meta.env.VITE_TURNSTILE_SITE_KEY`. Site keys are public; the secret never leaves the Worker.
- Load `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` (allowed by the CSP) when the Contact room opens, then render with **`action: 'contact'`** (required — the Worker rejects any other action):

```ts
const widgetId = turnstile.render('#turnstile', {
  sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
  action: 'contact',
  theme: 'light',
  callback: (token: string) => { tokenRef = token; submitBtn.disabled = false; },
  'expired-callback': () => { tokenRef = ''; submitBtn.disabled = true; },
});
```

- Tokens are single-use: call `turnstile.reset(widgetId)` after **every** submit attempt (success or error).
- Honeypot: a real `<input name="website">` inside the form, visually hidden **off-screen** (not `display:none`, which some bots skip), with `tabindex="-1"`, `autocomplete="off"`, `aria-hidden="true"`; label it "No llenar". Send its value as `website`.
- No-JS fallback: the form needs JS (Turnstile). Keep the `mailto:` link visible as the progressive-enhancement path.

Minimal call:

```ts
const res = await fetch('/api/contact', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name, email, message, turnstileToken, website }),
});
const data = await res.json(); // always JSON
if (data.ok) { /* success */ } else { switch (data.error.code) { /* … */ } }
```

## 6. Configuration

| Name | Kind | Where | Example |
|---|---|---|---|
| `TURNSTILE_SECRET_KEY` | **secret** | `wrangler secret put` / `.dev.vars` | — |
| `ALLOWED_ORIGINS` | var | `wrangler.toml` | `https://example.com` |
| `TURNSTILE_ALLOWED_HOSTNAMES` | var (optional) | `wrangler.toml` / `.dev.vars` | `example.com` (default: hosts of `ALLOWED_ORIGINS`) |
| `CONTACT_FROM` | var | `wrangler.toml` | `contacto@example.com` |
| `CONTACT_TO` | var | `wrangler.toml` (= binding `destination_address`) | verified inbox |
| `ENVIRONMENT`, `BUILD_VERSION`, `BUILD_COMMIT`, `BUILD_TIME` | var | toml / `--var` at deploy | — |
| `CONTACT_RATE_LIMITER` | binding | `[[ratelimits]]` | 5 / 60 s |
| `CONTACT_EMAIL` | binding | `[[send_email]]` | — |
| `ASSETS` | binding | `[assets]` | `../dist` |
| `VITE_TURNSTILE_SITE_KEY` | **required** site build var | shell / CI, or root `.env.production` | public site key; without it the contact form stays hidden |
| `SITE_URL` | **required** site build var | shell / CI, or root `.env.production` | `https://example.com` — absolute origin used for canonical and `og:image` URLs (relative otherwise) |

## 7. Commands (from `worker/`)

```sh
pnpm install
pnpm run check          # tsc --noEmit + vitest run
export SITE_URL=https://example.com VITE_TURNSTILE_SITE_KEY=0x4AAAA...   # or root .env.production
pnpm run build:site     # validates both vars, builds the root site with them, installs dist/_headers
cp .dev.vars.example .dev.vars && pnpm dev   # wrangler dev on :8787 (runs build:site first)
# deploy (manually; always from worker/ — wrangler runs [build] first):
pnpm exec wrangler deploy --var BUILD_COMMIT:$(git rev-parse --short HEAD) --var BUILD_TIME:$(date -u +%FT%TZ) --var BUILD_VERSION:1.0.0
```

### Build & deploy pipeline

`wrangler.toml` has `[build] command = "pnpm run build:site"`, so **every** `wrangler deploy`
(and `wrangler dev` / `wrangler types`) rebuilds the site first. A deploy can therefore never
ship a `dist/` produced by a plain root `pnpm build`, which would lack `_headers` (no CSP/HSTS).

`build:site` (`worker/scripts/build-site.mjs`):

1. Resolves `SITE_URL` and `VITE_TURNSTILE_SITE_KEY` from the process environment, falling back to
   the repo-root `.env`, `.env.local`, `.env.production`, `.env.production.local` (the real env wins,
   as in Vite).
2. **Fails fast** (exit 1, clear message) if either is missing/blank or `SITE_URL` is not an absolute
   `http(s)` URL — otherwise the contact form would stay hidden forever and `og:image` would be relative.
3. Runs the root `pnpm run build` with both variables explicitly in its environment (`SITE_URL` is read
   by `vite.config.ts`, `VITE_TURNSTILE_SITE_KEY` by `import.meta.env`).
4. Copies `worker/config/_headers` to `dist/_headers`.

Wrangler runs `build.command` from the directory it was invoked in (it does not resolve `build.cwd`
against the config file), so run wrangler from `worker/`. The script itself uses absolute paths.
In CI (e.g. Workers Builds) set the root directory to `worker/` and define both variables as
build variables.

## 8. One-time Cloudflare setup (manual)

1. Add the domain to Cloudflare (DNS on Cloudflare). Replace `REPLACE_DOMAIN` in `wrangler.toml`.
2. **Email Routing** → enable for the zone (adds MX/SPF/DKIM records) → *Destination addresses* → add and **verify** the inbox → put it in `REPLACE_VERIFIED_DESTINATION` (both `CONTACT_TO` and `destination_address`). Sender `contacto@<domain>` must be on that zone.
3. **Turnstile** → add widget (Managed mode) for `<domain>`; set the site key as `VITE_TURNSTILE_SITE_KEY` and the public origin as `SITE_URL` (both required by `build:site`) and run `pnpm exec wrangler secret put TURNSTILE_SECRET_KEY`. Create a second widget with hostname `localhost` for development (`.dev.vars`).
4. `pnpm exec wrangler login` (interactive) — or, for CI, a scoped API token (*Workers Scripts:Edit*, *Workers Routes:Edit*, account-level only).
5. **WAF → Rate limiting rules** (Free plan: 1 rule, 10 s counting period): `http.request.uri.path eq "/api/contact" and http.request.method eq "POST"`, 3 requests / 10 s per IP, action Block (10 s). The Worker's binding adds the 5 / min limit on top. Optionally a custom WAF rule blocking any method other than `POST`/`OPTIONS` on `/api/contact`.
6. Security → **Bot Fight Mode** on (then check the browser console for CSP violations from its JS detections, and that the form still submits). SSL/TLS → *Full (strict)*, *Always Use HTTPS*, min TLS 1.2. Scrape Shield → **Email Obfuscation off**; Speed → **Rocket Loader off** (CSP).
7. First deploy, then verify: `curl -I https://<domain>/` (CSP/HSTS), `curl https://<domain>/api/health`, and one real form submission.
