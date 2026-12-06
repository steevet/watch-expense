import { z } from 'zod';

/*
 * Validation for everything the browser sends. The server never trusts
 * request bodies: zod checks the shape and limits before anything is saved.
 */

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address').max(254));

export const registerSchema = z.object({
  email,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(128),
});

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Dates must be YYYY-MM-DD');
const amount = z.number().min(0).max(1_000_000_000);
const id = z.string().min(1).max(64);

const transaction = z.object({
  id,
  date: isoDate,
  kind: z.enum(['expense', 'income']),
  category: z.string().min(1).max(40),
  amount: amount.positive(),
  note: z.string().max(200),
});

const goal = z.object({
  id,
  name: z.string().min(1).max(60),
  target: amount.positive(),
  saved: amount,
  due: isoDate,
});

/** The whole AppState the front end saves. Unknown fields are dropped. */
export const appStateSchema = z.object({
  version: z.literal(1),
  transactions: z.array(transaction).max(50_000),
  // Map keys in MongoDB can't contain "." or start with "$".
  budgets: z.record(z.string().regex(/^[^.$][^.]{0,39}$/), amount),
  goals: z.array(goal).max(500),
});

export type AppStateInput = z.infer<typeof appStateSchema>;