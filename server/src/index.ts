import { createApp } from './app.js';
import { config } from './config.js';
import { connectToDatabase } from './db.js';

try {
  await connectToDatabase(config.mongoUri);
} catch (error) {
  console.error('Could not connect to MongoDB. Check MONGODB_URI in server/.env,');
  console.error('your database user password, and Network Access in Atlas.');
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

createApp().listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});