import { isProd } from '../config/env.js';

export function notFound(req, res) {
  res.status(404).json({ ok: false, error: `Not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    ok: false,
    error: status >= 500 && isProd ? 'Something went wrong' : err.message,
  });
}
