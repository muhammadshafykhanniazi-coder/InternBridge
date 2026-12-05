// Regression test: under Jest the MongoDB driver used to send an empty "client"
// handshake document, so every real connection failed with
// "Missing required sub-document 'driver' in the client metadata document".
// A fake server captures the first message the driver sends and checks it.
const net = require('net');
const { BSON } = require('bson');
const mongoose = require('mongoose');
const { connectDB } = require('../../src/config/db');

function readHandshake(buf) {
  // OP_QUERY: 16-byte header, 4-byte flags, collection name (C string), skip + return counts, then the document.
  let i = 20;
  while (buf[i] !== 0) i += 1;
  i += 1 + 8;
  return BSON.deserialize(buf.subarray(i, i + buf.readInt32LE(i)));
}

test('the driver sends its name and version in the handshake', async () => {
  const hello = await new Promise((resolve, reject) => {
    const server = net
      .createServer((socket) => {
        socket.once('data', (buf) => {
          resolve(readHandshake(buf));
          socket.destroy();
          server.close();
        });
      })
      .listen(0, '127.0.0.1', () => {
        connectDB(`mongodb://127.0.0.1:${server.address().port}/handshake`, { serverSelectionTimeoutMS: 1000 }).catch(() => {});
      });
    setTimeout(() => reject(new Error('no handshake received')), 8000);
  });
  await mongoose.disconnect().catch(() => {});

  expect(hello.client.driver.name).toMatch(/nodejs/);
  expect(hello.client.driver.version).toEqual(expect.any(String));
}, 15000);
