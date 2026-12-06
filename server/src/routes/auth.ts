import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { endSession, startSession } from '../lib/session.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { Ledger } from '../models/Ledger.js';
import { User } from '../models/User.js';
import { loginSchema, registerSchema } from '../schemas.js';

const BCRYPT_ROUNDS = 12;

// Compared against when the email doesn't exist, so a wrong email takes as long
// as a wrong password and response times don't reveal who has an account.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

// At most 20 sign-up or login attempts per 15 minutes from one address.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in 15 minutes.' },
});

export const authRouter = Router();

// POST /api/auth/register  { email, password }
authRouter.post('/register', authLimiter, async (req, res) => {
  const { email, password } = registerSchema.parse(req.body);

  if (await User.exists({ email })) {
    res.status(409).json({ error: 'An account with that email already exists' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ email, passwordHash });
  await Ledger.create({ user: user._id }); // an empty ledger: no amounts until they add some

  startSession(res, user.id);
  res.status(201).json({ user: { id: user.id, email: user.email } });
});

// POST /api/auth/login  { email, password }
authRouter.post('/login', authLimiter, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  const user = await User.findOne({ email });
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !passwordMatches) {
    // Same message either way, so nobody can test which emails have accounts.
    res.status(401).json({ error: 'Wrong email or password' });
    return;
  }

  startSession(res, user.id);
  res.json({ user: { id: user.id, email: user.email } });
});

// POST /api/auth/logout
authRouter.post('/logout', (_req, res) => {
  endSession(res);
  res.status(204).end();
});

// GET /api/auth/me  → who is signed in (used when the page loads)
authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId).select('email');
  if (!user) {
    // Valid cookie, but the account no longer exists.
    endSession(res);
    res.status(401).json({ error: 'Not signed in' });
    return;
  }
  res.json({ user: { id: user.id, email: user.email } });
});