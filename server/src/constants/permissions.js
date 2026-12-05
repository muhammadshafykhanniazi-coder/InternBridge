// Every permission in the system, written as "resource:action".
// Routes refer to these constants (P.USERS_MANAGE) instead of typing strings,
// so a typo becomes a crash at startup instead of a silent security hole.
const P = Object.freeze({
  PROFILE_READ_OWN: 'profile:read_own',
  PROFILE_UPDATE_OWN: 'profile:update_own',
  PROFILE_READ: 'profile:read',
  PROFILE_UPDATE_ACADEMIC: 'profile:update_academic',

  INTERNSHIP_READ_OWN: 'internship:read_own',
  INTERNSHIP_WRITE_OWN: 'internship:write_own',
  INTERNSHIP_READ: 'internship:read',
  INTERNSHIP_VERIFY_COMPLETION: 'internship:verify_completion',

  DOCUMENTS_UPLOAD_OWN: 'documents:upload_own',
  DOCUMENTS_READ_OWN: 'documents:read_own',
  DOCUMENTS_READ: 'documents:read',
  DOCUMENTS_REVIEW: 'documents:review',

  ASSIGNMENTS_READ: 'assignments:read',
  ASSIGNMENTS_MANAGE: 'assignments:manage',

  MARKS_READ_OWN: 'marks:read_own',
  MARKS_READ: 'marks:read',
  MARKS_AWARD_COMMITTEE: 'marks:award_committee',
  MARKS_AWARD_INCHARGE: 'marks:award_incharge',
  MARKS_AWARD_FACULTY: 'marks:award_faculty',
  MARKS_CORRECT: 'marks:correct',
  MARKS_RELEASE: 'marks:release',

  SITELINKS_MANAGE: 'sitelinks:manage',

  ORGANIZATIONS_READ: 'organizations:read',
  ORGANIZATIONS_MANAGE: 'organizations:manage',

  OPPORTUNITIES_READ: 'opportunities:read',
  OPPORTUNITIES_MANAGE: 'opportunities:manage',

  DEADLINES_MANAGE: 'deadlines:manage',

  POLICY_READ: 'policy:read',
  POLICY_MANAGE: 'policy:manage',
  WORKFLOW_MANAGE: 'workflow:manage',
  USERS_MANAGE: 'users:manage',
  ACADEMICS_READ: 'academics:read',
  ACADEMICS_MANAGE: 'academics:manage',

  REPORTS_READ: 'reports:read',
  REPORTS_EXPORT: 'reports:export',
  ANALYTICS_READ: 'analytics:read',

  AUDIT_READ: 'audit:read',
});

const ALL_PERMISSIONS = Object.freeze(Object.values(P));

// Words that mean "this permission changes data". HOD must never hold one.
const WRITE_ACTION_WORDS = ['manage', 'review', 'award', 'update', 'write', 'upload', 'correct', 'release', 'verify'];

function isWritePermission(code) {
  const action = code.split(':')[1] || '';
  return WRITE_ACTION_WORDS.some((word) => action.includes(word));
}

module.exports = { P, ALL_PERMISSIONS, isWritePermission };
