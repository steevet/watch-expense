import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { Ledger } from '../models/Ledger.js';
import { appStateSchema } from '../schemas.js';

export const dataRouter = Router();

// Every route below needs a signed-in user.
dataRouter.use(requireAuth);

// GET /api/data  → the signed-in user's transactions, budgets and goals
dataRouter.get('/', async (req, res) => {
  // .lean() returns plain objects instead of full Mongoose documents: faster, and ready to send.
  const ledger = await Ledger.findOne({ user: req.userId }).lean();

  res.json({
    version: 1,
    transactions: ledger?.transactions ?? [],
    budgets: ledger?.budgets ?? {},
    goals: ledger?.goals ?? [],
  });
});

// PUT /api/data  { version, transactions, budgets, goals }  → replace the user's data
dataRouter.put('/', async (req, res) => {
  const state = appStateSchema.parse(req.body);

  await Ledger.updateOne(
    { user: req.userId }, // only ever this user's ledger
    { transactions: state.transactions, budgets: state.budgets, goals: state.goals },
    { upsert: true, runValidators: true }, // create it if it doesn't exist yet
  );

  res.json({ savedAt: new Date().toISOString() });
});