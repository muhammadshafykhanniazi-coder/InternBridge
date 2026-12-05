// Mirrors server/src/constants/documents.js so the screens know what each document needs.
export const DOCUMENTS = [
  { type: 'intake', label: 'Internship intake form', needsFile: false, weekly: false, chain: ['Faculty Supervisor', 'Internship office'], help: 'Company, dates and your site supervisor. Approve this first: it moves you to "Doing an internship".' },
  { type: 'agreement', label: 'Internship agreement', needsFile: true, weekly: false, chain: ['Faculty Supervisor', 'Internship office'], help: 'The signed agreement from the company (PDF).' },
  { type: 'proposal', label: 'Internship proposal', needsFile: true, weekly: false, chain: ['Faculty Supervisor'], help: 'What you plan to work on.' },
  { type: 'weekly_log', label: 'Weekly log', needsFile: true, weekly: true, chain: ['Faculty Supervisor'], help: 'One log for every week of the internship.' },
  { type: 'final_report', label: 'Final report', needsFile: true, weekly: false, chain: ['Faculty Supervisor'], help: 'Your site supervisor also reads this before marking you.' },
  { type: 'reflective_summary', label: 'Reflective summary', needsFile: true, weekly: false, chain: ['Faculty Supervisor'], help: 'What you learned.' },
];

export const docByType = Object.fromEntries(DOCUMENTS.map((d) => [d.type, d]));

// Label and badge colour for each status.
export const STATUS = {
  none: { label: 'Not started', tone: 'slate' },
  draft: { label: 'Draft', tone: 'slate' },
  submitted: { label: 'Waiting for review', tone: 'brand' },
  changes_requested: { label: 'Changes requested', tone: 'amber' },
  approved: { label: 'Approved', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'rose' },
};

// Same as the server: a rejected document can be fixed and submitted again.
export const EDITABLE = ['draft', 'changes_requested', 'rejected'];

// Who the document is waiting for, in plain words.
export function waitingFor(submission) {
  if (!submission || submission.status !== 'submitted') return null;
  return submission.awaiting === 'office' ? 'Internship office' : 'Faculty Supervisor';
}
