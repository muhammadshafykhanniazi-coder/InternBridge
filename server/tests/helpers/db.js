// Starts a throwaway in-memory MongoDB for API tests.
// The first run downloads a MongoDB binary (about 100 MB), so it can take a minute.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
require('../../src/models'); // register every model so its indexes get built

let mongod;

async function startDB() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await mongoose.syncIndexes(); // unique indexes must exist before the duplicate tests run
}

// Empties every collection but keeps the indexes. Uses the raw driver, so the
// audit log's "no delete" rule (a Mongoose hook) does not block test cleanup.
async function clearDB() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function stopDB() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}

module.exports = { startDB, clearDB, stopDB };
