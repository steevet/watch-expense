import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Not found' });
};

/**
 * Express 5 sends any error thrown in a route (including in async code) here,
 * so routes don't need try/catch. Known problems get a clear message;
 * anything else is logged and hidden from the browser.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: err.issues[0]?.message ?? 'Invalid input' });
    return;
  }
  if (err?.code === 11000) {
    // MongoDB duplicate key: two sign-ups with the same email at the same moment.
    res.status(409).json({ error: 'An account with that email already exists' });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: 'That is too much data to save at once' });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Request body is not valid JSON' });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
};