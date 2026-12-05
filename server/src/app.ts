import cookieParser from 'cookie-parser';
import express from 'express';

/** Builds the Express app. Kept separate from index.ts so tests can use it without a real port. */
export function createApp() {
  const app = express();

  app.disable('x-powered-by'); // don't advertise the framework
  app.use(express.json({ limit: '2mb' })); // parse JSON bodies, refuse huge ones
  app.use(cookieParser()); // fill req.cookies

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  return app;
}