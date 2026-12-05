import mongoose from 'mongoose';

const DATABASE_NAME = 'watch-expense';

export async function connectToDatabase(uri: string): Promise<void> {
  // Reject queries on fields that aren't in the schema instead of silently matching everything.
  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    dbName: DATABASE_NAME,
    serverSelectionTimeoutMS: 10_000, // give up after 10 s instead of hanging
  });

  console.log(`Connected to MongoDB (database "${DATABASE_NAME}")`);
}