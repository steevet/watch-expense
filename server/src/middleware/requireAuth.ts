import type { NextFunction, Request, Response } from 'express';
import { readSession, SESSION_COOKIE } from '../lib/session.js';

// Tell TypeScript that requests can carry the signed-in user's id.
declare module 'express-serve-static-core' {
  interface Request {
    userId?: string;
  }
}

/** Lets the request through only with a valid session cookie, and records who it is. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const userId = readSession(req.cookies?.[SESSION_COOKIE]);
  if (!userId) {
    res.status(401).json({ error: 'Not signed in' });
    return;
  }
  req.userId = userId;
  next();
}