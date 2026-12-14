import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Dev-only adapter to run the Vercel serverless function locally with `npm run dev`
      // without Express. Ignored completely during `vite build` (Vercel runs api/ natively).
      {
        name: 'vercel-api-dev-middleware',
        apply: 'serve',
        configureServer(server) {
          const env = loadEnv(mode, process.cwd(), '');
          if (!process.env.GEMINI_API_KEY && env.GEMINI_API_KEY) {
            process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
          }

          server.middlewares.use(
            '/api/questions/generate',
            async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
              if (req.url && req.url !== '/' && !req.url.startsWith('/?')) {
                next();
                return;
              }
              try {
                const mod = (await server.ssrLoadModule('/api/questions/generate.ts')) as {
                  default: (r: IncomingMessage, s: ServerResponse) => Promise<void>;
                };
                await mod.default(req, res);
              } catch (err) {
                console.error('[vite-dev-api]', err);
                if (!res.headersSent) {
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json; charset=utf-8');
                  res.end(
                    JSON.stringify({
                      error: 'Could not load serverless handler in dev mode.',
                      code: 'GENERATION_FAILED',
                    })
                  );
                }
              }
            }
          );
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
