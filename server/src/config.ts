import dotenv from 'dotenv';

// Load server/.env into process.env (quietly).
dotenv.config({ quiet: true });

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}. Add it to server/.env (see .env.example).`);
  }
  return value;
}

const jwtSecret = required('JWT_SECRET');
if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET is too short. Use at least 32 random characters.');
}

/** Settings read once at startup. The app fails fast if any are missing. */
export const config = {
  mongoUri: required('MONGODB_URI'),
  jwtSecret,
  port: Number(process.env.PORT ?? 3000),
  isProduction: process.env.NODE_ENV === 'production',
};