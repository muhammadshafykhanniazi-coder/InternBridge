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
  STUDENT_ACADEMIC_UPDATED: 'student.academic_updated',
  STUDENT_PROFILE_UPDATED: 'student.profile_updated',
  COMMITTEE_CREATED: 'committee.created',
  COMMITTEE_UPDATED: 'committee.updated',
  ASSIGNMENT_CREATED: 'assignment.created',
  ASSIGNMENT_ENDED: 'assignment.ended',
  ASSIGNMENT_REASSIGNED: 'assignment.reassigned',
  SUBMISSION_SAVED: 'submission.saved',
  SUBMISSION_SUBMITTED: 'submission.submitted',
  SUBMISSION_REVIEWED: 'submission.reviewed',
  DEADLINE_CREATED: 'deadline.created',
  DEADLINE_CHANGED: 'deadline.changed',
  DEADLINE_EXTENDED_FOR_STUDENT: 'deadline.extended_for_student',
  POLICY_CHANGED: 'policy.changed',
  MARKS_SAVED: 'marks.saved',
  MARKS_FINALIZED: 'marks.finalized',
  MARKS_CORRECTED: 'marks.corrected',
  MARKS_RELEASED: 'marks.released',
  SITE_LINK_CREATED: 'sitelink.created',
  SITE_LINK_REVOKED: 'sitelink.revoked',
  OPPORTUNITY_CREATED: 'opportunity.created',
  OPPORTUNITY_UPDATED: 'opportunity.updated',
  STUDENT_FILE_UPLOADED: 'student.file_uploaded',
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
