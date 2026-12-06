import type { CookieOptions, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export const SESSION_COOKIE = 'we_session';
const SESSION_DAYS = 7;

const cookieOptions: CookieOptions = {
  httpOnly: true, // JavaScript in the page can't read it, so an XSS bug can't steal it
  sameSite: 'lax', // not sent on cross-site form posts (CSRF protection)
  secure: config.isProduction, // HTTPS only once deployed
  path: '/',
  maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
};

/** Sign a token that says "this browser belongs to userId" and store it in a cookie. */
export function startSession(res: Response, userId: string): void {
  const token = jwt.sign({ sub: userId }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: `${SESSION_DAYS}d`,
  });
  res.cookie(SESSION_COOKIE, token, cookieOptions);
}

export function endSession(res: Response): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

/** The user id inside a valid token, or null if it is missing, forged or expired. */
export function readSession(token: string | undefined): string | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    return typeof payload === 'object' && typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}