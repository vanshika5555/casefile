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
  });
});

export default router;
