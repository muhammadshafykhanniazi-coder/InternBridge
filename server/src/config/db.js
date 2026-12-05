const os = require('os');
const dns = require('dns');
const mongoose = require('mongoose');

// The MongoDB driver (v7) normally loads Node's "os" module with a dynamic
// import(). Jest cannot run dynamic imports without an experimental flag, so
// under Jest the driver silently sent an empty handshake and MongoDB refused it
// ("Missing required sub-document 'driver'"). Handing the driver "os" directly
// avoids the dynamic import everywhere: in the app, the seed script and tests.
const driverOptions = Object.freeze({ runtimeAdapters: { os } });

// "mongodb+srv://" addresses (MongoDB Atlas) need a DNS SRV lookup. On some Windows PCs and
// networks Node's own DNS resolver cannot do it and fails with "querySrv ECONNREFUSED", even
// though the browser works. For SRV addresses we point Node's resolver at public DNS servers.
// Set DNS_SERVERS in .env to change them, or DNS_SERVERS=system to keep the computer's own.
const DEFAULT_DNS_SERVERS = ['8.8.8.8', '1.1.1.1'];

function dnsServersFor(uri, setting = process.env.DNS_SERVERS) {
  if (!String(uri).startsWith('mongodb+srv://')) return null;
  if (setting && setting.trim().toLowerCase() === 'system') return null;
  const list = (setting || '').split(',').map((s) => s.trim()).filter(Boolean);
  return list.length ? list : DEFAULT_DNS_SERVERS;
}

async function connectDB(uri, options = {}) {
  mongoose.set('strictQuery', true);
  const servers = dnsServersFor(uri);
  if (servers) dns.setServers(servers);
  await mongoose.connect(uri, { ...driverOptions, ...options });
  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB, driverOptions, dnsServersFor };
