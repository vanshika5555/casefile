import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { env, isProd } from './config/env.js';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import usersRouter from './routes/users.js';
import casesRouter from './routes/cases.js';
import dailyRouter from './routes/daily.js';
import leaderboardRouter from './routes/leaderboard.js';
import squadsRouter from './routes/squads.js';
import shareRouter, { loadShare } from './routes/share.js';
import adminRouter from './routes/admin.js';
import practiceRouter from './routes/practice.js';
import statsRouter from './routes/stats.js';
import { notFound, errorHandler } from './middleware/error.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'"],
          'style-src': ["'self'", "'unsafe-inline'"],
          'font-src': ["'self'", 'data:'],
          'img-src': ["'self'", 'data:', 'blob:'],
          'connect-src': ["'self'", 'wss:', 'ws:'],
          'media-src': ["'self'", 'blob:'],
        },
      },
    })
  );
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  // gzip/brotli-negotiated responses: the JS bundle and JSON shrink ~70%
  app.use(compression());
  app.use(morgan(isProd ? 'combined' : 'dev'));

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/cases', casesRouter);
  app.use('/api/daily', dailyRouter);
  app.use('/api/leaderboard', leaderboardRouter);
  app.use('/api/squads', squadsRouter);
  app.use('/api/share', shareRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/practice', practiceRouter);
  app.use('/api/stats', statsRouter);

  // production: the same server delivers the built React app (one origin → simple, secure cookies)
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  if (isProd && fs.existsSync(dist)) {
    app.use(
      express.static(dist, {
        index: false,
        setHeaders: (res, file) => {
          // hashed build output never changes; everything else may
          if (/[\\/]assets[\\/]/.test(file)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          else if (/sw\.js$|manifest\.webmanifest$/.test(file)) res.setHeader('Cache-Control', 'no-cache');
          else res.setHeader('Cache-Control', 'public, max-age=604800');
        },
      })
    );
    // the page shell, read once; link-preview tags are filled in per request (they need absolute URLs)
    const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
    const PREVIEW_TAGS = /\s*<meta (?:property="og:[^"]*"|name="twitter:[^"]*")[^>]*>/g;
    const withBase = (req) => shell.replace(/content="\/og\.png"/, `content="${req.protocol}://${req.get('host')}/og.png"`);
    // shared results: the same app, with link-preview tags for that result
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    app.get('/r/:id', async (req, res, next) => {
      try {
        const s = await loadShare(req.params.id);
        if (!s) return next();
        const base = `${req.protocol}://${req.get('host')}`;
        const title = `${s.correct ? 'Caught the killer' : 'The killer escaped'} · ${s.title} · ${s.score} pts`;
        const desc = `${s.player?.displayName || 'A detective'} played “${s.title}” on CASEFILE, the AI murder-mystery game. Can you do better?`;
        const tags = [
          ['og:title', title], ['og:description', desc], ['og:image', `${base}/api/share/${s.id}/card.png`], ['og:image:width', '1200'], ['og:image:height', '630'],
          ['og:url', `${base}/r/${s.id}`], ['og:type', 'website'],
        ].map(([k, v]) => `<meta property="${k}" content="${esc(v)}" />`).join('') +
          `<meta name="twitter:card" content="summary_large_image" /><meta name="twitter:image" content="${esc(`${base}/api/share/${s.id}/card.png`)}" />`;
        const html = shell.replace(PREVIEW_TAGS, '').replace('</head>', `${tags}</head>`).replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
        res.set('Cache-Control', 'no-cache').type('html').send(html);
      } catch (err) {
        next(err);
      }
    });
    app.get(/^\/(?!api\/|socket\.io\/).*/, (req, res) => {
      res.set('Cache-Control', 'no-cache').type('html').send(withBase(req));
    });
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
