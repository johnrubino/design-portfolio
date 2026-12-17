/// <reference types="vitest/config" />
import { Readable, pipeline } from 'node:stream';
import { defineConfig, loadEnv, type Plugin, type PreviewServer, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Serves /api/creature in `npm run dev` and `npm run preview`, the same function Vercel runs.
 * Put CREATURE_API_KEY (and any other CREATURE_* setting) in beta/.env.local.
 * Without a key it answers 503 and the sandbox uses its scripted replies.
 */
function creatureApi(mode: string): Plugin {
  function setup(server: ViteDevServer | PreviewServer) {
    server.middlewares.use((req, _res, next) => {
      if (req.url && /^\/admin\/creature\/?(\?|$)/.test(req.url)) {
        req.url = req.url.replace(/^\/admin\/creature\/?/, '/admin/creature.html');
      }
      next();
    });
    const env = loadEnv(mode, process.cwd(), ['CREATURE_', 'KV_']);
    Object.assign(process.env, env);
    server.middlewares.use('/api/creature', async (req, res) => {
      try {
        const mod = 'ssrLoadModule' in server
          ? await server.ssrLoadModule('/api/creature.js')
          : await import(new URL('./api/creature.js', import.meta.url).href);
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
        // Cancel the model call when the visitor stops (the browser closes the request).
        const gone = new AbortController();
        res.on('close', () => gone.abort());
        const response: Response = await mod.POST(new Request('http://localhost/api/creature', {
          method: 'POST', headers, body: Buffer.concat(chunks), signal: gone.signal,
        }));
        res.statusCode = response.status;
        response.headers.forEach((v, k) => res.setHeader(k, v));
        if (response.body) pipeline(Readable.fromWeb(response.body as import('node:stream/web').ReadableStream), res, () => {});
        else res.end();
      } catch (err) {
        server.config.logger.error(`[creature] ${String(err)}`);
        res.statusCode = 500;
        res.end();
      }
    });
  }
  return { name: 'creature-api', configureServer: setup, configurePreviewServer: setup };
}

export default defineConfig(({ mode }) => ({
  define: {
    'import.meta.env.VITE_STUDIO_CONNECTED': JSON.stringify(
      process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'develop' ? 'true' : 'false'
    ),
  },
  // The artifact preview build is served from a sub-path, so assets are relative.
  base: mode === 'artifact' ? './' : '/',
  plugins: [react(), creatureApi(mode)],
  build: {
    rollupOptions: mode === 'artifact' ? {} : {
      input: ['index.html', 'admin/creature.html'],
    },
    target: 'es2022',
    // Serve images and fonts as files, never inlined as base64 (brief §10).
    assetsInlineLimit: 0,
  },
  test: { include: ['src/**/*.test.ts', 'api/**/*.test.js'] },
}));
