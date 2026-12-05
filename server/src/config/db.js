const os = require('os');
const mongoose = require('mongoose');

// The MongoDB driver (v7) normally loads Node's "os" module with a dynamic
// import(). Jest cannot run dynamic imports without an experimental flag, so
// under Jest the driver silently sent an empty handshake and MongoDB refused it
// ("Missing required sub-document 'driver'"). Handing the driver "os" directly
// avoids the dynamic import everywhere: in the app, the seed script and tests.
const driverOptions = Object.freeze({ runtimeAdapters: { os } });

async function connectDB(uri, options = {}) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { ...driverOptions, ...options });
  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB, driverOptions };
