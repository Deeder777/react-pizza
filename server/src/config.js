import { fileURLToPath } from 'node:url';

// All environment variables are read in this one file, so the rest of the
// code never touches process.env directly. If a required value is missing
// the server refuses to start instead of failing later on a request.

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name}. See .env.example.`);
  }
  return value;
}

const jwtSecret = required('JWT_SECRET');
if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long.');
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  isProduction: process.env.NODE_ENV === 'production',

  databaseUrl: required('DATABASE_URL'),
  databaseSsl: process.env.DATABASE_SSL === 'true',
  dbPoolMax: Number(process.env.DB_POOL_MAX ?? 10),

  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',

  // bcrypt work factor: each +1 doubles the hashing time. 12 is a common
  // production value; the tests lower it so they run quickly.
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 12),

  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  rateLimitEnabled: process.env.RATE_LIMIT_ENABLED !== 'false',

  // Folder with the built frontend. Defaults to <project root>/dist.
  // Set FRONTEND_DIR to an empty value to run the API on its own.
  frontendDir:
    process.env.FRONTEND_DIR ?? fileURLToPath(new URL('../../dist', import.meta.url)),
};
