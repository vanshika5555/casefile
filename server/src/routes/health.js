import { Router } from 'express';
import { dbState } from '../config/db.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'casefile-api',
    db: dbState(),
    uptime: Math.round(process.uptime()),
    time: new Date().toISOString(),
    // Render sets this on every deploy, so you can see which commit is live
    commit: process.env.RENDER_GIT_COMMIT ? process.env.RENDER_GIT_COMMIT.slice(0, 7) : null,
  });
});

export default router;
