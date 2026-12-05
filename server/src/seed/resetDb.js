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
  const db = mongoose.connection.db;
  const name = db.databaseName;
  try {
    await db.dropDatabase();
  } catch (err) {
    // A MongoDB Atlas user with "Read and write to any database" may not drop a whole database.
    // Dropping every collection one by one gives the same clean start.
    if (err.codeName !== 'Unauthorized' && err.code !== 13) throw err;
    for (const { name: collection } of await db.listCollections({}, { nameOnly: true }).toArray()) {
      if (!collection.startsWith('system.')) await db.dropCollection(collection);
    }
  }
  console.log(`Emptied database "${name}". Now run: npm run seed:demo`);
  await disconnectDB();
}

main().catch(async (err) => {
  console.error('Reset failed:', err.message);
  await disconnectDB();
  process.exit(1);
});
