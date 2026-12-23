/**
 * la-torre edge Worker.
 *
 * Static files (the Vite build) are served by Workers Static Assets without
 * invoking this code; only /api/* runs here (see run_worker_first in wrangler.toml).
 *
 *   GET  /api/health   liveness probe
 *   GET  /api/status   build metadata
 *   POST /api/contact  contact form → email
 */
import { handleContact } from './contact';
import type { Env } from './env';
import { error, log, ok, parseList, preflight, resolveCorsOrigin, type RequestContext } from './http';

type Route = { methods: readonly string[]; handler: (req: Request, env: Env, ctx: RequestContext) => Promise<Response> | Response };

const SERVICE = 'la-torre-api';

const routes: Record<string, Route> = {
  '/api/health': {
    methods: ['GET', 'HEAD'],
    handler: (_req, _env, ctx) => ok(ctx, { status: 'ok' }),
  },
  '/api/status': {
    methods: ['GET', 'HEAD'],
    handler: (_req, env, ctx) =>
      ok(ctx, {
        service: SERVICE,
        environment: env.ENVIRONMENT ?? 'unknown',
        version: env.BUILD_VERSION ?? 'dev',
        commit: env.BUILD_COMMIT ?? null,
        builtAt: env.BUILD_TIME ?? null,
      }),
  },
  '/api/contact': {
    methods: ['POST'],
    handler: handleContact,
  },
};

export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const ctx: RequestContext = {
    requestId: request.headers.get('CF-Ray') ?? crypto.randomUUID(),
    corsOrigin: resolveCorsOrigin(request.headers.get('Origin'), parseList(env.ALLOWED_ORIGINS)),
  };

  try {
    if (!url.pathname.startsWith('/api/')) {
      // Only reached if an asset request falls through to the Worker.
      return env.ASSETS ? await env.ASSETS.fetch(request) : error(ctx, 'NOT_FOUND');
    }

    const route = routes[url.pathname];
    if (!route) return error(ctx, 'NOT_FOUND');

    if (request.method === 'OPTIONS') {
      if (!ctx.corsOrigin) return error(ctx, 'FORBIDDEN_ORIGIN');
      return preflight(ctx, route.methods.join(', '));
    }
    if (!route.methods.includes(request.method)) {
      return error(ctx, 'METHOD_NOT_ALLOWED', { headers: { Allow: [...route.methods, 'OPTIONS'].join(', ') } });
    }

    const response = await route.handler(request, env, ctx);
    return request.method === 'HEAD' ? new Response(null, response) : response;
  } catch (err) {
    // Details go to Workers Logs only; the client gets a generic error and the request id.
    log('error', 'unhandled', {
      requestId: ctx.requestId,
      path: url.pathname,
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    });
    return error(ctx, 'INTERNAL_ERROR');
  }
}

export default {
  fetch: (request, env) => handleRequest(request, env),
} satisfies ExportedHandler<Env>;
