const ApiError = require('../utils/ApiError');
const { ALL_PERMISSIONS } = require('../constants/permissions');
const { ROLES } = require('../constants/roles');

// Each guard is tagged so a unit test can prove every route has one.
function tagGuard(fn, kind, value) {
  fn.isAuthorizationGuard = true;
  fn.guardKind = kind;
  fn.guardValue = value;
  return fn;
}

// Coarse check on the role code, e.g. authorizeRole('hod').
function authorizeRole(...roles) {
  roles.forEach((r) => {
    if (!Object.values(ROLES).includes(r)) throw new Error(`authorizeRole: unknown role "${r}"`);
  });
  return tagGuard(
    function roleGuard(req, res, next) {
      if (!req.user) throw ApiError.unauthorized();
      if (!roles.includes(req.user.roleCode)) throw ApiError.forbidden();
      next();
    },
    'role',
    roles
  );
}

// Main check: does the user's role hold this permission? With several codes,
// any one of them is enough (e.g. profile:read or profile:read_own).
function authorizePermission(...codes) {
  codes.forEach((c) => {
    if (!ALL_PERMISSIONS.includes(c)) throw new Error(`authorizePermission: unknown permission "${c}"`);
  });
  return tagGuard(
    function permissionGuard(req, res, next) {
      if (!req.user || !req.permissions) throw ApiError.unauthorized();
      const allowed = codes.some((c) => req.permissions.has(c));
      if (!allowed) throw ApiError.forbidden();
      next();
    },
    'permission',
    codes
  );
}

// For routes any logged-in user may call (their own profile, their notifications).
// Being explicit keeps the "every route has a guard" test meaningful.
const anyAuthenticated = tagGuard(
  function anyAuthenticatedGuard(req, res, next) {
    if (!req.user) throw ApiError.unauthorized();
    next();
  },
  'authenticated',
  null
);

// For routes that need no login at all, such as /auth/login.
const publicRoute = tagGuard(
  function publicGuard(req, res, next) {
    next();
  },
  'public',
  null
);

module.exports = { authorizeRole, authorizePermission, anyAuthenticated, publicRoute, tagGuard };
