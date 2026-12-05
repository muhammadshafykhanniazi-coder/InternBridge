// The documents a student hands in, and who must approve each one, in order.
// "faculty"  = the student's Faculty Supervisor.
// "office"   = the Internship Incharge OR an Internship Committee member covering the student's program.
// "incharge" = the Internship Incharge only.
//
// The intake (internship registration) form comes first, before the student has a supervisor:
// student registers the internship -> Internship Incharge approves -> then a Faculty Supervisor
// is assigned (assignments need an approved intake) -> every other document goes to that supervisor.
const { ROLES } = require('./roles');

const DOC_TYPES = Object.freeze({
  INTAKE: 'intake', // internship details form: company, dates, site supervisor
  AGREEMENT: 'agreement',
  PROPOSAL: 'proposal',
  WEEKLY_LOG: 'weekly_log',
  FINAL_REPORT: 'final_report',
  REFLECTIVE_SUMMARY: 'reflective_summary',
});

const DOC_RULES = Object.freeze({
  // allowsFile: the student may also attach the signed registration form (PDF/image), but it is optional.
  [DOC_TYPES.INTAKE]: { label: 'Internship registration form', needsFile: false, allowsFile: true, needsForm: true, weekly: false, chain: ['incharge'] },
  [DOC_TYPES.AGREEMENT]: { label: 'Internship agreement', needsFile: true, needsForm: false, weekly: false, chain: ['faculty', 'office'] },
  [DOC_TYPES.PROPOSAL]: { label: 'Internship proposal', needsFile: true, needsForm: false, weekly: false, chain: ['faculty'] },
  [DOC_TYPES.WEEKLY_LOG]: { label: 'Weekly log', needsFile: true, needsForm: false, weekly: true, chain: ['faculty'] },
  [DOC_TYPES.FINAL_REPORT]: { label: 'Final report', needsFile: true, needsForm: false, weekly: false, chain: ['faculty'] },
  [DOC_TYPES.REFLECTIVE_SUMMARY]: { label: 'Reflective summary', needsFile: true, needsForm: false, weekly: false, chain: ['faculty'] },
});

const STAGE_REVIEWERS = Object.freeze({
  faculty: [ROLES.FACULTY_SUPERVISOR],
  office: [ROLES.INTERNSHIP_INCHARGE, ROLES.COMMITTEE],
  incharge: [ROLES.INTERNSHIP_INCHARGE],
});

const STAGE_NAMES = Object.freeze({
  faculty: 'the Faculty Supervisor',
  office: 'the Internship Incharge or Committee',
  incharge: 'the Internship Incharge',
});

const SUBMISSION_STATUSES = Object.freeze(['draft', 'submitted', 'changes_requested', 'approved', 'rejected']);

// Statuses in which the student may still edit (if the deadline allows).
// "rejected" is included so a student is never stuck: they fix the document (or enter a new
// company in the intake form) and submit again, which starts the approval chain from the beginning.
const EDITABLE_STATUSES = Object.freeze(['draft', 'changes_requested', 'rejected']);

const MAX_WEEKS = 20;

module.exports = { DOC_TYPES, DOC_RULES, STAGE_REVIEWERS, STAGE_NAMES, SUBMISSION_STATUSES, EDITABLE_STATUSES, MAX_WEEKS };
