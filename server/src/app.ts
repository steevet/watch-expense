import cookieParser from 'cookie-parser';
import express from 'express';
import { errorHandler, notFound } from './middleware/errors.js';
import { authRouter } from './routes/auth.js';
import { dataRouter } from './routes/data.js';



/** Builds the Express app. Kept separate from index.ts so tests can use it without a real port. */
export function createApp() {
  const app = express();

  app.disable('x-powered-by'); // don't advertise the framework
  app.use(express.json({ limit: '2mb' })); // parse JSON bodies, refuse huge ones
  app.use(cookieParser()); // fill req.cookies

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/api/auth', authRouter);
  app.use('/api/data', dataRouter);

  app.use('/api', notFound);
  app.use(errorHandler); // must be last

  return app;
}