// Database for API tests. Two ways to run:
//
// 1. Against a MongoDB you already have running (recommended):
//      MONGODB_TEST_URI=mongodb://127.0.0.1:27017 npm run test:api
//    Each test file gets its own throwaway database (internbridge_test_<random>),
//    which is deleted at the end. Your real "internbridge" database is never touched.
//
// 2. Without MONGODB_TEST_URI, mongodb-memory-server downloads and starts a
//    temporary MongoDB (version pinned in package.json under config.mongodbMemoryServer).
const crypto = require('crypto');
const mongoose = require('mongoose');
const { connectDB } = require('../../src/config/db');
require('../../src/models'); // register every model so its indexes get built

let mongod;

async function startDB() {
  const externalUri = process.env.MONGODB_TEST_URI;
  if (externalUri) {
    const dbName = `internbridge_test_${crypto.randomBytes(4).toString('hex')}`;
    await connectDB(externalUri, { dbName, serverSelectionTimeoutMS: 5000 });
  } else {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri(), { serverSelectionTimeoutMS: 10000 });
  }
  await mongoose.syncIndexes(); // unique indexes must exist before the duplicate tests run
}

// Empties every collection but keeps the indexes. Uses the raw driver, so the
// audit log's "no delete" rule (a Mongoose hook) does not block test cleanup.
async function clearDB() {
  const name = mongoose.connection.name || '';
  if (process.env.MONGODB_TEST_URI && !name.startsWith('internbridge_test_')) {
    throw new Error(`Refusing to clear database "${name}": it is not a test database.`);
  }
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function stopDB() {
  if (mongoose.connection.readyState === 1 && process.env.MONGODB_TEST_URI) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}

module.exports = { startDB, clearDB, stopDB };
