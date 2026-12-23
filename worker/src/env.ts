/**
 * Bindings and configuration for the Worker.
 * Non-secret values live in wrangler.toml [vars]; secrets are set with
 * `wrangler secret put` (production) or `.dev.vars` (local). Never commit secrets.
 */
export interface Env {
  /** Static assets (the Vite build in ../dist). Optional so tests can omit it. */
  ASSETS?: Fetcher;

  /** Workers Rate Limiting binding, keyed per client IP. */
  CONTACT_RATE_LIMITER: RateLimit;

  /** send_email binding, locked to one verified destination address. */
  CONTACT_EMAIL: SendEmail;

  /** SECRET. Turnstile secret key for the site widget. */
  TURNSTILE_SECRET_KEY: string;

  /** Comma-separated list of allowed browser origins, e.g. "https://example.com". */
  ALLOWED_ORIGINS: string;

  /**
   * Optional comma-separated hostnames accepted in the Turnstile siteverify
   * response. Defaults to the hostnames of ALLOWED_ORIGINS.
   */
  TURNSTILE_ALLOWED_HOSTNAMES?: string;

  /** Sender address on a domain with Cloudflare Email Routing enabled. */
  CONTACT_FROM: string;

  /** Must equal the send_email binding's destination_address. */
  CONTACT_TO: string;

  /** "production" | "development" — informational only. */
  ENVIRONMENT?: string;

  /** Build metadata, injected at deploy time with `wrangler deploy --var`. */
  BUILD_VERSION?: string;
  BUILD_COMMIT?: string;
  BUILD_TIME?: string;
}
