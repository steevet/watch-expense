import { model, Schema } from 'mongoose';

// Sub-documents stored inside a ledger. They keep the front end's own `id`,
// so Mongo's automatic _id is turned off for them.
const transactionSchema = new Schema(
  {
    id: { type: String, required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    kind: { type: String, required: true, enum: ['expense', 'income'] },
    category: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    note: { type: String, default: '' },
  },
  { _id: false, id: false },
);

const goalSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    target: { type: Number, required: true, min: 0 },
    saved: { type: Number, required: true, min: 0 },
    due: { type: String, required: true }, // YYYY-MM-DD
  },
  { _id: false, id: false },
);

/**
 * One ledger per user: all of their transactions, budget limits and goals.
 * The app always loads and saves this as a whole, so it is one document.
 */
const ledgerSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    transactions: { type: [transactionSchema], default: [] },
    budgets: { type: Map, of: Number, default: {} },
    goals: { type: [goalSchema], default: [] },
  },
  { timestamps: true },
);

export const Ledger = model('Ledger', ledgerSchema);