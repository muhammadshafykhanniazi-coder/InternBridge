const crypto = require('crypto');
const bcrypt = require('bcryptjs');

// 12 rounds is a good real-world cost. Tests use 4 so they run fast on slower laptops.
const SALT_ROUNDS = process.env.NODE_ENV === 'test' ? 4 : 12;

// At least 8 characters with an uppercase letter, a lowercase letter, a digit and a symbol.
const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;
const PASSWORD_RULE_TEXT =
  'Password must be 8 to 128 characters and include an uppercase letter, a lowercase letter, a number and a symbol.';

function hashPassword(plain) {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

// Random temporary password that always satisfies PASSWORD_RULE, e.g. "Kp7#x2Qm9rTa".
function generateTempPassword() {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '#@$%&*!?';
  const all = upper + lower + digits + symbols;
  const pick = (set) => set[crypto.randomInt(set.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < 12) chars.push(pick(all));
  // Shuffle so the first four characters are not predictable types.
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

module.exports = { SALT_ROUNDS, hashPassword, verifyPassword, generateTempPassword, PASSWORD_RULE, PASSWORD_RULE_TEXT };
