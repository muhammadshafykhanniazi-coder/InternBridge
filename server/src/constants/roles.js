// The seven roles. The codes are stored in the database, so never rename them.
const ROLES = Object.freeze({
  STUDENT: 'student',
  COMMITTEE: 'committee',
  INTERNSHIP_INCHARGE: 'internship_incharge',
  PROGRAM_INCHARGE: 'program_incharge',
  HOD: 'hod',
  FACULTY_SUPERVISOR: 'faculty_supervisor',
  SITE_SUPERVISOR: 'site_supervisor', // no User account: uses a secure link (Step 6)
});

// Which records each role may touch. Used by the scope engine in Step 2.
const SCOPE_TYPES = Object.freeze({
  student: 'own',
  committee: 'committee_programs',
  internship_incharge: 'all',
  program_incharge: 'program',
  hod: 'department',
  faculty_supervisor: 'assigned',
  site_supervisor: 'token',
});

const ROLE_NAMES = Object.freeze({
  student: 'Student',
  committee: 'Internship Committee',
  internship_incharge: 'Internship Incharge',
  program_incharge: 'Program Incharge',
  hod: 'Head of Department',
  faculty_supervisor: 'Faculty Supervisor',
  site_supervisor: 'Site Supervisor',
});

// Roles that log in with an email and password.
const ACCOUNT_ROLES = Object.freeze(Object.values(ROLES).filter((r) => r !== ROLES.SITE_SUPERVISOR));

module.exports = { ROLES, SCOPE_TYPES, ROLE_NAMES, ACCOUNT_ROLES };
