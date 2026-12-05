const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/tokens');
const { User } = require('../models');

// Loads the user from the JWT in "Authorization: Bearer <token>".
// Sets req.user (with role and permission codes) or answers 401.
// If the user still has a temporary password, every route answers 403 except
// the few that pass { allowPendingPasswordChange: true }.
function makeAuthenticate({ allowPendingPasswordChange = false } = {}) {
  return async function authenticateUser(req, res, next) {
    const header = req.get('authorization') || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw ApiError.unauthorized('Your session is invalid or has expired. Please log in again.');
    }

    const user = await User.findById(payload.sub)
      .select('+tokenVersion')
      .populate({ path: 'role', populate: { path: 'permissions', select: 'code' } });

    // Same answer for "no such user", "deactivated" and "signed out": never reveal which.
    if (!user || user.status !== 'active' || user.tokenVersion !== payload.tv || !user.role) {
      throw ApiError.unauthorized('Your session is invalid or has expired. Please log in again.');
    }

    if (user.mustChangePassword && !allowPendingPasswordChange) {
      throw ApiError.forbidden('Change your temporary password before continuing.', 'PASSWORD_CHANGE_REQUIRED');
    }

    req.user = user;
    req.permissions = new Set(user.role.permissions.map((p) => p.code));
    next();
  };
}

const authenticateUser = makeAuthenticate();
const authenticateAllowPasswordChange = makeAuthenticate({ allowPendingPasswordChange: true });

module.exports = { authenticateUser, authenticateAllowPasswordChange, makeAuthenticate };
