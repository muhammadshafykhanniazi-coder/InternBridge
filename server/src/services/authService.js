const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const ApiError = require('../utils/ApiError');
const { User } = require('../models');
const { ROLES, ROLE_NAMES } = require('../constants/roles');
const { verifyPassword, hashPassword, SALT_ROUNDS } = require('../utils/password');
const { signAccessToken } = require('../utils/tokens');
const { logAudit, AUDIT_ACTIONS } = require('./auditService');

// A real hash of a random string, so a login for an unknown email takes as
// long as a login with a wrong password (hides which emails exist).
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), SALT_ROUNDS);

// After the password is checked: is this account allowed on the tab (and role) it used?
// Returns an error message, or null when it is fine.
function portalProblem(user, portal, role) {
  if (!portal) return null;
  const isStudent = user.roleCode === ROLES.STUDENT;
  if (portal === 'student' && !isStudent) return 'This is a staff account. Please sign in on the Staff tab.';
  if (portal === 'staff' && isStudent) return 'This is a student account. Please sign in on the Student tab.';
  if (portal === 'staff' && role !== user.roleCode) {
    return `This account is not registered as ${ROLE_NAMES[role]}. Choose the role that matches your account.`;
  }
  return null;
}

async function login({ email, password, portal, role }, req) {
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

  // Checked only after a correct password, so a stranger cannot use it to learn who is staff.
  const problem = portalProblem(user, portal, role);
  if (problem) {
    await logAudit({
      req,
      actor: user._id,
      actorRole: user.roleCode,
      action: AUDIT_ACTIONS.LOGIN_FAILED,
      entityType: 'User',
      entityId: user._id,
      reason: `wrong ${portal} tab${role ? ` (picked ${role})` : ''}`,
    });
    throw ApiError.forbidden(problem, 'WRONG_PORTAL');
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

module.exports = { login, changePassword, logout, portalProblem };
