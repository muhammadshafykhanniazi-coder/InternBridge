const env = require('./config/env');
const { connectDB } = require('./config/db');
const { createApp } = require('./app');

async function start() {
  await connectDB(env.mongoUri);
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`InternBridge API running on http://localhost:${env.port}`); // eslint-disable-line no-console
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message); // eslint-disable-line no-console
  process.exit(1);
});
