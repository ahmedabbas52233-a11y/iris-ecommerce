import 'dotenv/config';

const REQUIRED = ['PGHOST', 'PGPORT', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'JWT_SECRET'];

const missing = REQUIRED.filter((key) => !process.env[key]);

if (missing.length > 0) {
  // This is exactly the class of error that produces a confusing stack trace
  // three layers deep at request time ("password authentication failed")
  // instead of a clear message at boot time. Fail loudly, immediately.
  console.error(
    `Missing required environment variable(s): ${missing.join(', ')}.\n` +
      'Copy backend/.env.example to backend/.env and fill in real values before starting the server.'
  );
  process.exit(1);
}

if (process.env.JWT_SECRET === 'replace_with_a_long_random_string') {
  console.error(
    'JWT_SECRET is still set to the placeholder value from .env.example. ' +
      "Generate a real one with: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\""
  );
  process.exit(1);
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  nodeEnv: process.env.NODE_ENV || 'development',
};
