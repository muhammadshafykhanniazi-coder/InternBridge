// Marks out of 100: 20 shared by the Committee and the Internship Incharge (the
// split depends on the marking policy), 40 from the Faculty Supervisor, 40 from
// the Site Supervisor.
const { ROLES } = require('./roles');
const { P } = require('./permissions');

const TOTAL_MARKS = 100;
const OFFICE_MARKS = 20; // committeeMax + inchargeMax must equal this
const FACULTY_MARKS = 40;
const SITE_MARKS = 40;

const POLICY_MODES = Object.freeze(['committee_only', 'incharge_only', 'shared']);

// The four evaluator slots. One evaluation row per student per slot.
// maxField is the policy field that gives the slot's maximum.
const EVALUATORS = Object.freeze({
  committee: { roleCode: ROLES.COMMITTEE, permission: P.MARKS_AWARD_COMMITTEE, maxField: 'committeeMax', label: 'Internship Committee' },
  incharge: { roleCode: ROLES.INTERNSHIP_INCHARGE, permission: P.MARKS_AWARD_INCHARGE, maxField: 'inchargeMax', label: 'Internship Incharge' },
  faculty: { roleCode: ROLES.FACULTY_SUPERVISOR, permission: P.MARKS_AWARD_FACULTY, maxField: 'facultyMax', label: 'Faculty Supervisor' },
  site: { roleCode: ROLES.SITE_SUPERVISOR, permission: null, maxField: 'siteMax', label: 'Site Supervisor' }, // token link, Step 6
});

// Which slot a logged-in user fills. The slot always comes from the server, never from the request.
function evaluatorSlotFor(roleCode) {
  return Object.keys(EVALUATORS).find((slot) => EVALUATORS[slot].roleCode === roleCode) || null;
}

// mode (+ committeeMax for "shared") -> the four maximums.
function policyMaxima(mode, committeeMax) {
  if (mode === 'committee_only') return { committeeMax: OFFICE_MARKS, inchargeMax: 0, facultyMax: FACULTY_MARKS, siteMax: SITE_MARKS };
  if (mode === 'incharge_only') return { committeeMax: 0, inchargeMax: OFFICE_MARKS, facultyMax: FACULTY_MARKS, siteMax: SITE_MARKS };
  return { committeeMax, inchargeMax: OFFICE_MARKS - committeeMax, facultyMax: FACULTY_MARKS, siteMax: SITE_MARKS };
}

module.exports = { TOTAL_MARKS, OFFICE_MARKS, FACULTY_MARKS, SITE_MARKS, POLICY_MODES, EVALUATORS, evaluatorSlotFor, policyMaxima };
