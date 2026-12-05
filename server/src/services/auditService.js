const { AuditLog } = require('../models');

// Action names used across the app. Add new ones here so reports can group them.
const AUDIT_ACTIONS = Object.freeze({
  LOGIN_SUCCESS: 'auth.login_success',
  LOGIN_FAILED: 'auth.login_failed',
  PASSWORD_CHANGED: 'auth.password_changed',
  LOGOUT: 'auth.logout',
  USER_CREATED: 'user.created',
  USER_STATUS_CHANGED: 'user.status_changed',
  USER_PASSWORD_RESET: 'user.password_reset',
  ROLE_PERMISSIONS_SEEDED: 'role.permissions_seeded',
  DEPARTMENT_CREATED: 'department.created',
  PROGRAM_CREATED: 'program.created',
});

// req is optional; when given, actor, role and IP come from it.
async function logAudit({ req, actor, actorLabel, actorRole, action, entityType, entityId, before, after, reason }) {
  return AuditLog.create({
    actor: actor ?? req?.user?._id,
    actorLabel,
    actorRole: actorRole ?? req?.user?.roleCode,
    action,
    entityType,
    entityId,
    before,
    after,
    reason,
    ip: req?.ip,
  });
}

module.exports = { logAudit, AUDIT_ACTIONS };
