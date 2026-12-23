import { createServer, defineConfig, type Plugin, type ViteDevServer } from 'vite'

// Minimal Node typing so this file type-checks without @types/node (see tsconfig.node.json).
declare const process: { env: Record<string, string | undefined>; cwd(): string }

/** Public origin, e.g. https://example.com — enables canonical, absolute OG URLs, sitemap. */
const SITE_URL = process.env.SITE_URL?.trim().replace(/\/+$/, '') || undefined

/**
 * Static-first HTML: replaces placeholders in index.html with markup rendered in Node.
 *   <!--HEAD-->   meta / OG / JSON-LD        (src/engine/markup.ts)
 *   <!--WORLD-->  hero + tower illustration  (src/engine/markup.ts)
 *   <!--QUICK-->  quick-view cover + index   (src/engine/markup.ts)
 *   <!--ROOMS-->  every room, renderAllRooms() (src/rooms/index.ts)
 *   <!--CHROME--> room shell, doorway, elevator, intro, live regions
 *   <!--FOOTER--> owner line + template credit (src/engine/markup.ts)
 *
 * Modules are loaded through Vite's SSR loader so TS, imports (and future CSS imports in
 * rooms) resolve the same way as in the app: the dev server's own loader in `vite`,
 * a short-lived middleware server in `vite build`.
 */
const ROOMS_ENTRY = '/src/rooms/index.ts'
const MARKUP_ENTRY = '/src/engine/markup.ts'
const WATCHED = /[\\/]src[\\/](rooms[\\/]|content\.ts|engine[\\/](markup|copy|floors)\.ts)/

interface RoomsModule {
  renderAllRooms(): string
}
interface MarkupModule {
  renderHead(siteUrl?: string): string
  renderWorld(): string
  renderQuick(): string
  renderChrome(): string
  renderFooter(): string
}

function staticHtml(): Plugin {
  let dev: ViteDevServer | undefined

  async function withLoader<T>(fn: (load: (id: string) => Promise<Record<string, unknown>>) => Promise<T>): Promise<T> {
    if (dev) return fn((id) => dev!.ssrLoadModule(id))
    const tmp = await createServer({
      configFile: false,
      root: process.cwd(),
      logLevel: 'error',
      appType: 'custom',
      server: { middlewareMode: true, hmr: false, watch: null },
      optimizeDeps: { noDiscovery: true, include: [] },
      ssr: { noExternal: ['gsap'] },
    })
    try {
      return await fn((id) => tmp.ssrLoadModule(id))
    } finally {
      await tmp.close()
    }
  }

  return {
    name: 'torre:static-html',
    configureServer(server) {
      dev = server
    },
    handleHotUpdate({ file, server }) {
      // HTML is generated from these modules: a full reload re-runs transformIndexHtml.
      if (WATCHED.test(file)) server.ws.send({ type: 'full-reload' })
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return withLoader(async (load) => {
          const rooms = (await load(ROOMS_ENTRY)) as unknown as RoomsModule
          const markup = (await load(MARKUP_ENTRY)) as unknown as MarkupModule
          const parts: Record<string, string> = {
            HEAD: markup.renderHead(SITE_URL),
            WORLD: markup.renderWorld(),
            QUICK: markup.renderQuick(),
            ROOMS: rooms.renderAllRooms(),
            CHROME: markup.renderChrome(),
            FOOTER: markup.renderFooter(),
          }
          let out = html
          for (const [key, value] of Object.entries(parts)) {
            const token = `<!--${key}-->`
            if (!out.includes(token)) throw new Error(`[torre:static-html] missing ${token} in index.html`)
            // Function replacer: room HTML may legitimately contain "$&"-like sequences.
            out = out.replace(token, () => value)
          }
          return out
        })
      },
    },
  }
}

/** robots.txt always; sitemap.xml (home only — hash routes are not separate URLs) with SITE_URL. */
function crawlerFiles(): Plugin {
  const robots = (): string =>
    ['User-agent: *', 'Allow: /', ...(SITE_URL ? [`Sitemap: ${SITE_URL}/sitemap.xml`] : []), ''].join('\n')
  return {
    name: 'torre:crawler-files',
    configureServer(server) {
      server.middlewares.use('/robots.txt', (_req, res) => {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.end(robots())
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots() })
      if (!SITE_URL) return
      const today = new Date().toISOString().slice(0, 10)
      const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        `  <url><loc>${SITE_URL}/</loc><lastmod>${today}</lastmod></url>`,
        '</urlset>',
        '',
      ].join('\n')
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap })
    },
  }
}

export default defineConfig({
  plugins: [staticHtml(), crawlerFiles()],
  // gsap ships ESM; inline it in the SSR loader so rooms may import it at module scope.
  ssr: { noExternal: ['gsap'] },
  server: {
    proxy: { '/api': 'http://localhost:8787' },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: false,
  },
})
