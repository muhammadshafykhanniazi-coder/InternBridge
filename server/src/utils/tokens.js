const jwt = require('jsonwebtoken');
const env = require('../config/env');

// The token holds only the user id and tokenVersion. Role and permissions are
// read fresh from the database on every request, so a role change applies at once.
function signAccessToken(user) {
  return jwt.sign({ sub: String(user._id), tv: user.tokenVersion }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    algorithm: 'HS256',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
}

module.exports = { signAccessToken, verifyAccessToken };
