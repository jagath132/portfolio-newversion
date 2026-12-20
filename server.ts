import express from 'express';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import dotenv from 'dotenv';
import portfolio from './api/portfolio';
import contact from './api/contact';
import session from './api/session';
import image from './api/image';
import { withPortfolioMetadata } from './lib/pageHtml';
import { readPortfolio } from './lib/storage';

dotenv.config({ path: ['.env.local', '.env.vercel-admin.local', '.env'] });

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '127.0.0.1';
  app.all('/api/portfolio', portfolio);
  app.all('/api/contact', contact);
  app.all('/api/session', session);
  app.all('/api/image', image);
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }));

  async function publicHtml(template: string, path: string) {
    try {
      const normalized = path.replace(/\/index\.html$/, '') || '/';
      const { data } = await readPortfolio();
      return withPortfolioMetadata(template, data, normalized, process.env.PUBLIC_SITE_URL);
    } catch {
      // Serve the packaged portfolio when its published snapshot is unavailable.
      return template;
    }
  }

  if (process.argv.includes('--dev')) {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
    app.use(vite.middlewares);
    app.get('*', async (req, res, next) => {
      try {
        const admin = req.path === '/admin' || req.path.startsWith('/admin/');
        const entry = admin ? 'admin/index.html' : 'index.html';
        const template = await readFile(resolve(entry), 'utf8');
        const html = admin ? template : await publicHtml(template, req.path);
        res.type('html').send(await vite.transformIndexHtml(req.originalUrl, html));
      } catch (error) {
        vite.ssrFixStacktrace(error as Error);
        next(error);
      }
    });
  } else {
    const dist = resolve('dist');
    app.use('/admin', express.static(resolve(dist, 'admin')));
    app.get(['/', '/index.html', '/projects/:slug', '/projects/:slug/index.html'], async (req, res, next) => {
      try {
        const template = await readFile(resolve(dist, 'index.html'), 'utf8');
        res.type('html').set('Cache-Control', 'no-cache').send(await publicHtml(template, req.path));
      } catch (error) {
        next(error);
      }
    });
    app.use(express.static(dist));
  }

  const server = app.listen(port, host, () => {
    const address = server.address();
    const listeningPort = address && typeof address !== 'string' ? address.port : port;
    console.log('Portfolio listening on http://' + host + ':' + listeningPort);
  });
}

startServer().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

