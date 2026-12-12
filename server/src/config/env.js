import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

function secret(name) {
  const v = process.env[name];
  if (v) return v;
  if (isProd) throw new Error(`${name} must be set in production`);
  console.warn(`[env] ${name} not set — using an insecure dev secret`);
  return `dev-only-${name}-change-me`;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 5000,
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  MONGO_URI: process.env.MONGO_URI || '',
  AI_API_KEY: process.env.AI_API_KEY || '',
  AI_MODEL: process.env.AI_MODEL || 'gemini-3.5-flash',
  CASES_PER_DAY: Number(process.env.CASES_PER_DAY) || 10,
  GUEST_CASES_PER_DAY: Number(process.env.GUEST_CASES_PER_DAY) || 3, // one-click visitors share the AI budget
  AI_TIMEOUT_MS: Number(process.env.AI_TIMEOUT_MS) || 90_000,
  QUESTIONS_PER_SUSPECT: Number(process.env.QUESTIONS_PER_SUSPECT) || 12,
  DAILY_TZ: process.env.DAILY_TZ || 'Asia/Kolkata',
  // comma-separated usernames allowed into /admin
  ADMIN_USERNAMES: (process.env.ADMIN_USERNAMES || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),

  JWT_ACCESS_SECRET: secret('JWT_ACCESS_SECRET'),
  JWT_REFRESH_SECRET: secret('JWT_REFRESH_SECRET'),
  ACCESS_TTL: process.env.ACCESS_TTL || '15m',
  REFRESH_DAYS: Number(process.env.REFRESH_DAYS) || 30,

  // cross-site deploys (client and API on different domains) need SameSite=None + Secure
  COOKIE_SECURE: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProd,
  // client and API are served from one origin, so Lax is right; set 'none' only for split deploys
  COOKIE_SAMESITE: process.env.COOKIE_SAMESITE || 'lax',
};

export { isProd };
