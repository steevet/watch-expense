import { model, Schema } from 'mongoose';

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Never the password itself: a bcrypt hash that can't be turned back into it.
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }, // adds createdAt and updatedAt
);

export const User = model('User', userSchema);