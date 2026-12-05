// Mirrors server/src/constants/marking.js.
export const EVALUATORS = {
  committee: { label: 'Internship Committee', maxField: 'committeeMax', role: 'committee' },
  incharge: { label: 'Internship Incharge', maxField: 'inchargeMax', role: 'internship_incharge' },
  faculty: { label: 'Faculty Supervisor', maxField: 'facultyMax', role: 'faculty_supervisor' },
  site: { label: 'Site Supervisor', maxField: 'siteMax', role: null },
};

export const POLICY_MODES = [
  { mode: 'shared', label: 'Shared: Committee and Incharge split the 20 marks' },
  { mode: 'committee_only', label: 'Committee only: the Committee gives all 20' },
  { mode: 'incharge_only', label: 'Incharge only: the Incharge gives all 20' },
];

// Which evaluator slot a staff role fills, or null.
export function slotForRole(roleCode) {
  return Object.keys(EVALUATORS).find((slot) => EVALUATORS[slot].role === roleCode) ?? null;
}

// Same rule as the server: whole or half marks between 0 and max.
export function checkMarks(value, max) {
  const n = Number(value);
  if (value === '' || Number.isNaN(n)) return 'Enter a number.';
  if (n < 0 || n > max) return `Marks must be between 0 and ${max}.`;
  if (!Number.isInteger(n * 2)) return 'Use whole or half marks (e.g. 35 or 35.5).';
  return null;
}
