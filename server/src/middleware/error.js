import { isProd } from '../config/env.js';

export function notFound(req, res) {
  res.status(404).json({ ok: false, error: `Not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return res.status(409).json({ ok: false, error: 'Already registered', fields: { [field]: `That ${field} is taken` } });
  }
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  // malformed JSON body
  if (err.type === 'entity.parse.failed') return res.status(400).json({ ok: false, error: 'Invalid JSON' });
  res.status(status).json({
    ok: false,
    error: status >= 500 && isProd ? 'Something went wrong' : err.message,
    ...(err.details || {}),
  });
}
