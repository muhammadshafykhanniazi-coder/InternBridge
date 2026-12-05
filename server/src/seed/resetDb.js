// Run with: npm run db:reset
// Deletes EVERYTHING in the database named in MONGODB_URI (users, documents, marks, audit log).
// Use it in development when old demo data gets in the way, then run `npm run seed:demo` again.
// Uploaded files in the uploads folder are not deleted.
const env = require('../config/env');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../config/db');

async function main() {
  if (env.nodeEnv === 'production') {
    throw new Error('db:reset is disabled when NODE_ENV=production.');
  }
  await connectDB(env.mongoUri);
  const name = mongoose.connection.db.databaseName;
  await mongoose.connection.db.dropDatabase();
  console.log(`Dropped database "${name}". Now run: npm run seed:demo`);
  await disconnectDB();
}

main().catch(async (err) => {
  console.error('Reset failed:', err.message);
  await disconnectDB();
  process.exit(1);
});
