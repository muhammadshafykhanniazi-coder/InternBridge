// Student documents and their approval chain.
//
// Student side:  save a draft (form and/or file) -> submit. Editing is only allowed while the
//                document is a draft or "changes requested", AND the deadline has not passed.
// Reviewer side: each document type has a chain of stages (constants/documents.js).
//                The intake (registration) form goes to the Internship Incharge only, and needs
//                no supervisor. The agreement goes Faculty Supervisor, then the office
//                (Internship Incharge or Committee). Other documents: Faculty only.
//                A reviewer can only decide at the stage that is waiting for their role,
//                and only for students inside their scope.
const ApiError = require('../utils/ApiError');
const { Submission, StudentProfile, SupervisorAssignment } = require('../models');
const { DOC_RULES, STAGE_REVIEWERS, STAGE_NAMES, EDITABLE_STATUSES } = require('../constants/documents');
const { intakeFormSchema } = require('../validators/submission.validators');
const { toStoredFile } = require('../utils/storage');
const { withinScope } = require('./scopeService');
const { assertOpen } = require('./deadlineService');
const { logAudit, AUDIT_ACTIONS } = require('./auditService');

const POPULATE = [
  { path: 'student', select: 'regNo program semester section', populate: { path: 'user', select: 'name email' } },
  { path: 'reviews.reviewer', select: 'name' },
];

const FORM_SCHEMAS = { intake: intakeFormSchema };

function parseForm(docType, form) {
  const schema = FORM_SCHEMAS[docType];
  if (!schema) throw ApiError.badRequest('This document type has no form.');
  const result = schema.safeParse(form);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: ['form', ...i.path].join('.'), message: i.message }));
    throw ApiError.badRequest('Some form fields are invalid.', details);
  }
  return result.data;
}

async function ownProfile(userId) {
  const student = await StudentProfile.findOne({ user: userId });
  if (!student) throw ApiError.notFound('Student profile not found.');
  return student;
}

const byId = (id) => Submission.findById(id).populate(POPULATE);

// POST /submissions: a student starts a document (saved as a draft).
async function createSubmission(userId, body, file, req) {
  const student = await ownProfile(userId);
  const rules = DOC_RULES[body.docType];
  if (rules.weekly && !body.weekNo) throw ApiError.badRequest('A weekly log needs a week number (weekNo).');
  if (!rules.weekly && body.weekNo) throw ApiError.badRequest('Only weekly logs have a week number.');
  if (file && !rules.needsFile && !rules.allowsFile) throw ApiError.badRequest(`${rules.label} is a form, not a file upload.`);
  const weekNo = body.weekNo ?? null;

  await assertOpen(student, body.docType, weekNo);

  if (await Submission.exists({ student: student._id, docType: body.docType, weekNo })) {
    throw ApiError.conflict('You already started this document. Update it instead (PATCH /submissions/:id).');
  }

  const submission = await Submission.create({
    student: student._id,
    docType: body.docType,
    weekNo,
    form: body.form ? parseForm(body.docType, body.form) : undefined,
    file: file ? toStoredFile(file) : undefined,
  });
  await logAudit({ req, action: AUDIT_ACTIONS.SUBMISSION_SAVED, entityType: 'Submission', entityId: submission._id, after: { docType: submission.docType, weekNo, hasFile: Boolean(file) } });
  return byId(submission._id);
}

// The student who owns it may edit only an editable document, and only before the deadline.
async function assertStudentCanEdit(submission, userId) {
  const student = await ownProfile(userId);
  if (String(submission.student) !== String(student._id)) throw ApiError.notFound('Submission not found.');
  if (!EDITABLE_STATUSES.includes(submission.status)) {
    throw ApiError.conflict(`This document is ${submission.status.replace('_', ' ')} and can no longer be edited.`);
  }
  await assertOpen(student, submission.docType, submission.weekNo);
  return student;
}

// PATCH /submissions/:id: replace the form and/or upload a newer file. Old files are kept in previousFiles.
async function updateSubmission(submission, userId, body, file, req) {
  await assertStudentCanEdit(submission, userId);
  const rules = DOC_RULES[submission.docType];
  if (!body.form && !file) throw ApiError.badRequest('Send a form, a file, or both.');
  if (file && !rules.needsFile && !rules.allowsFile) throw ApiError.badRequest(`${rules.label} is a form, not a file upload.`);
  if (body.form) submission.form = parseForm(submission.docType, body.form);
  if (file) {
    if (submission.file) submission.previousFiles.push(submission.file);
    submission.file = toStoredFile(file);
  }
  await submission.save();
  await logAudit({ req, action: AUDIT_ACTIONS.SUBMISSION_SAVED, entityType: 'Submission', entityId: submission._id, after: { formUpdated: Boolean(body.form), newFile: Boolean(file) } });
  return byId(submission._id);
}

// POST /submissions/:id/submit: send it for review. Starts (again) at the first stage.
async function submit(submission, userId, req) {
  await assertStudentCanEdit(submission, userId);
  const rules = DOC_RULES[submission.docType];
  if (rules.needsFile && !submission.file) throw ApiError.badRequest('Upload the file before submitting.');
  if (rules.needsForm && !submission.form) throw ApiError.badRequest('Fill in the form before submitting.');
  // The first reviewer is the Faculty Supervisor. Without one the document would wait in nobody's queue.
  if (rules.chain[0] === 'faculty' && !(await SupervisorAssignment.exists({ student: submission.student, isActive: true }))) {
    throw new ApiError(
      409,
      'NO_SUPERVISOR',
      'You do not have a Faculty Supervisor yet, so nobody can review this. Your draft is saved. A supervisor is assigned after the Internship Incharge approves your registration form.'
    );
  }
  const before = submission.status;
  const resent = before === 'rejected';
  submission.status = 'submitted';
  submission.currentStage = 0;
  submission.submittedAt = new Date();
  await submission.save();
  // A rejected registration form sent again: the student is back in the seeking list until the Incharge decides.
  if (submission.docType === 'intake' && resent) {
    await StudentProfile.updateOne({ _id: submission.student, internshipStatus: 'rejected' }, { internshipStatus: 'seeking' });
  }
  await logAudit({ req, action: AUDIT_ACTIONS.SUBMISSION_SUBMITTED, entityType: 'Submission', entityId: submission._id, before: { status: before }, after: { status: 'submitted' } });
  return byId(submission._id);
}

// POST /submissions/:id/review: approve, request changes, or reject at the current stage.
async function review(submission, user, { decision, comment }, req) {
  if (submission.status !== 'submitted') throw ApiError.conflict('This document is not waiting for a review.');
  const chain = DOC_RULES[submission.docType].chain;
  const stage = chain[submission.currentStage];
  // A document sent under an older, longer chain (before the intake went to the Incharge only).
  if (!stage) throw ApiError.conflict('This document was sent under an older approval route. Ask the student to submit it again.');
  if (!STAGE_REVIEWERS[stage].includes(user.roleCode)) {
    const who = STAGE_NAMES[stage] ?? 'another reviewer';
    throw ApiError.forbidden(`This document is waiting for ${who}.`, 'NOT_YOUR_STAGE');
  }

  const before = { status: submission.status, stage };
  const expectedStage = submission.currentStage;
  const set = {};
  if (decision === 'approve') {
    if (expectedStage === chain.length - 1) {
      set.status = 'approved';
      set.decidedAt = new Date();
    } else {
      set.currentStage = expectedStage + 1; // passes to the next stage (e.g. faculty -> office)
    }
  } else if (decision === 'request_changes') {
    set.status = 'changes_requested';
  } else {
    set.status = 'rejected';
    set.decidedAt = new Date();
  }

  // Conditional update: it only succeeds if the document is still at the stage we read.
  // If two reviewers click at the same moment, only the first one wins; the second gets 409.
  const result = await Submission.updateOne(
    { _id: submission._id, status: 'submitted', currentStage: expectedStage },
    { $set: set, $push: { reviews: { stage, reviewer: user._id, role: user.roleCode, decision, comment } } }
  );
  if (result.matchedCount === 0) throw ApiError.conflict('Someone else decided on this document just now. Refresh and check.');
  Object.assign(submission, set);

  // The registration (intake) form decides where the student stands. Approved: doing an internship.
  // Rejected: out of the seeking list, marked "Registration rejected" until they send it again.
  if (submission.docType === 'intake' && ['approved', 'rejected'].includes(submission.status)) {
    const internshipStatus = submission.status === 'approved' ? 'interning' : 'rejected';
    await StudentProfile.updateOne({ _id: submission.student._id ?? submission.student }, { internshipStatus });
  }

  await logAudit({
    req,
    action: AUDIT_ACTIONS.SUBMISSION_REVIEWED,
    entityType: 'Submission',
    entityId: submission._id,
    before,
    after: { status: submission.status, stage: submission.awaiting, decision },
    reason: comment,
  });
  return byId(submission._id);
}

// Loads a submission only if its student is inside the caller's scope (404 otherwise).
async function loadInScope(scope, id) {
  const submission = await Submission.findById(id);
  if (!submission) throw ApiError.notFound('Submission not found.');
  const visible = await StudentProfile.exists(withinScope(scope.studentFilter, { _id: submission.student }));
  if (!visible) throw ApiError.notFound('Submission not found.');
  return submission;
}

// For "awaiting=me": the (docType, stage) pairs this role decides.
function stagesForRole(roleCode) {
  const pairs = [];
  for (const [docType, rules] of Object.entries(DOC_RULES)) {
    rules.chain.forEach((stage, index) => {
      if (STAGE_REVIEWERS[stage].includes(roleCode)) pairs.push({ docType, currentStage: index });
    });
  }
  return pairs;
}

async function listSubmissions(scope, user, q) {
  const visible = await StudentProfile.find(scope.studentFilter).distinct('_id');
  const filter = { student: { $in: visible } };
  if (q.studentId) filter.student = { $in: visible.filter((id) => String(id) === q.studentId) };
  if (q.docType) filter.docType = q.docType;
  if (q.status) filter.status = q.status;
  if (q.awaiting === 'me') {
    const pairs = stagesForRole(user.roleCode);
    filter.status = 'submitted';
    filter.$or = pairs.length ? pairs : [{ _id: null }];
  }
  const [items, total] = await Promise.all([
    Submission.find(filter).sort({ submittedAt: 1, createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate(POPULATE),
    Submission.countDocuments(filter),
  ]);
  return { items, total, page: q.page, limit: q.limit };
}

module.exports = { createSubmission, updateSubmission, submit, review, loadInScope, listSubmissions, byId, stagesForRole };
