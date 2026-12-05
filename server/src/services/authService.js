const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const ApiError = require('../utils/ApiError');
const { User } = require('../models');
const { verifyPassword, hashPassword, SALT_ROUNDS } = require('../utils/password');
const { signAccessToken } = require('../utils/tokens');
const { logAudit, AUDIT_ACTIONS } = require('./auditService');

// A real hash of a random string, so a login for an unknown email takes as
// long as a login with a wrong password (hides which emails exist).
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), SALT_ROUNDS);

async function login({ email, password }, req) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash +tokenVersion');
  const ok = await verifyPassword(password, user ? user.passwordHash : DUMMY_HASH);

  if (!user || !ok || user.status !== 'active') {
    await logAudit({
      req,
      actor: user?._id,
      actorLabel: user ? undefined : `unknown:${email.toLowerCase()}`,
      actorRole: user?.roleCode,
      action: AUDIT_ACTIONS.LOGIN_FAILED,
      entityType: 'User',
      entityId: user?._id,
    });
    throw ApiError.unauthorized('Email or password is incorrect.');
  }

  user.lastLoginAt = new Date();
  await user.save();
  await logAudit({ req, actor: user._id, actorRole: user.roleCode, action: AUDIT_ACTIONS.LOGIN_SUCCESS, entityType: 'User', entityId: user._id });

  return { token: signAccessToken(user), mustChangePassword: user.mustChangePassword, user };
}

async function changePassword(userId, { currentPassword, newPassword }, req) {
  const user = await User.findById(userId).select('+passwordHash +tokenVersion');
  if (!user) throw ApiError.unauthorized();

  const ok = await verifyPassword(currentPassword, user.passwordHash);
  if (!ok) throw ApiError.badRequest('Current password is incorrect.');
  if (await verifyPassword(newPassword, user.passwordHash)) {
    throw ApiError.badRequest('New password must be different from the current one.');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  user.passwordChangedAt = new Date();
  user.tokenVersion += 1; // signs out every old session
  await user.save();

  await logAudit({ req, action: AUDIT_ACTIONS.PASSWORD_CHANGED, entityType: 'User', entityId: user._id });
  return { token: signAccessToken(user), user };
}

async function logout(userId, req) {
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
  await logAudit({ req, action: AUDIT_ACTIONS.LOGOUT, entityType: 'User', entityId: userId });
}

module.exports = { login, changePassword, logout };
