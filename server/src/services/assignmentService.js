// Supervisor assignments: which Faculty Supervisor looks after which student.
//
// Rules:
// - A student gets a supervisor only after the Internship Incharge has approved their
//   internship registration (intake) form.
// - Both the students and the faculty member must be inside the caller's scope
//   (a Program Incharge can only use their own program's students and faculty).
// - A student has at most one active PRIMARY supervisor, and may also have co-supervisors.
// - Rows are never deleted. Ending or reassigning sets isActive=false and
//   effectiveTo, so the full history stays visible.
// - Every change is written to the audit log.
const ApiError = require('../utils/ApiError');
const { SupervisorAssignment, StudentProfile, FacultyProfile, User, Submission } = require('../models');
const { ROLES } = require('../constants/roles');
const { withinScope } = require('./scopeService');
const { logAudit, AUDIT_ACTIONS } = require('./auditService');

const POPULATE = [
  { path: 'student', select: 'regNo program semester section', populate: { path: 'user', select: 'name email' } },
  { path: 'faculty', select: 'name email' },
  { path: 'assignedBy', select: 'name' },
  { path: 'endedBy', select: 'name' },
];

// Loads every listed student through the scope filter. If even one is missing
// (does not exist or is outside your scope) the whole request is refused with 404,
// and nothing is saved. The response does not say which one, so it leaks nothing.
async function loadStudentsInScope(scope, studentIds) {
  const students = await StudentProfile.find(withinScope(scope.studentFilter, { _id: { $in: studentIds } }));
  if (students.length !== studentIds.length) throw ApiError.notFound('One or more students were not found.');
  return students;
}

// facultyId is a FacultyProfile id. Returns the faculty member's User (assignments store the user id).
async function loadSupervisorInScope(scope, facultyId) {
  const profile = await FacultyProfile.findOne(withinScope(scope.facultyFilter, { _id: facultyId }));
  if (!profile) throw ApiError.notFound('Faculty member not found.');
  const user = await User.findById(profile.user);
  if (!user || user.roleCode !== ROLES.FACULTY_SUPERVISOR) throw ApiError.badRequest('This person is not a Faculty Supervisor.');
  if (user.status !== 'active') throw ApiError.badRequest('This Faculty Supervisor account is inactive.');
  return user;
}

const regNosOf = (students, ids) => students.filter((s) => ids.has(String(s._id))).map((s) => s.regNo);

// Students whose internship registration (intake) form is approved.
const approvedIntakeStudents = (studentIds) =>
  Submission.find({ docType: 'intake', status: 'approved', ...(studentIds ? { student: { $in: studentIds } } : {}) }).distinct('student');

async function assertIntakesApproved(students) {
  const approved = new Set((await approvedIntakeStudents(students.map((s) => s._id))).map(String));
  const waiting = new Set(students.filter((s) => !approved.has(String(s._id))).map((s) => String(s._id)));
  if (waiting.size) {
    throw new ApiError(
      409,
      'INTAKE_NOT_APPROVED',
      `These students' internship registration is not approved by the Internship Incharge yet: ${regNosOf(students, waiting).join(', ')}.`
    );
  }
}

// POST /assignments: assign one or many students to one supervisor.
async function createAssignments(scope, data, req) {
  const students = await loadStudentsInScope(scope, data.studentIds);
  const faculty = await loadSupervisorInScope(scope, data.facultyId);
  await assertIntakesApproved(students);
  const studentIds = students.map((s) => s._id);

  const active = await SupervisorAssignment.find({ student: { $in: studentIds }, isActive: true });

  // The same supervisor twice for one student makes no sense, whatever the type.
  const alreadyWithThem = new Set(active.filter((a) => String(a.faculty) === String(faculty._id)).map((a) => String(a.student)));
  if (alreadyWithThem.size) {
    throw ApiError.conflict(`Already assigned to this supervisor: ${regNosOf(students, alreadyWithThem).join(', ')}.`);
  }

  if (data.type === 'primary') {
    const hasPrimary = new Set(active.filter((a) => a.type === 'primary').map((a) => String(a.student)));
    if (hasPrimary.size) {
      throw ApiError.conflict(
        `These students already have a primary supervisor (use reassign instead): ${regNosOf(students, hasPrimary).join(', ')}.`
      );
    }
  }

  let created;
  try {
    created = await SupervisorAssignment.insertMany(
      studentIds.map((student) => ({ student, faculty: faculty._id, type: data.type, assignedBy: req.user._id, reason: data.reason }))
    );
  } catch (err) {
    // Two people assigning the same student at the same moment: the unique index stops the second one.
    if (err.code === 11000) throw ApiError.conflict('A student was assigned by someone else just now. Refresh and try again.');
    throw err;
  }

  // A student with a supervisor is never "seeking". Approval already set this; this keeps older data right too.
  await StudentProfile.updateMany({ _id: { $in: studentIds } }, { internshipStatus: 'interning' });

  for (const a of created) {
    await logAudit({
      req,
      action: AUDIT_ACTIONS.ASSIGNMENT_CREATED,
      entityType: 'SupervisorAssignment',
      entityId: a._id,
      after: { student: String(a.student), faculty: String(a.faculty), type: a.type },
      reason: data.reason,
    });
  }
  return SupervisorAssignment.find({ _id: { $in: created.map((a) => a._id) } }).populate(POPULATE);
}

// POST /assignments/reassign: move students' PRIMARY supervision to another faculty member.
async function reassign(scope, data, req) {
  const students = await loadStudentsInScope(scope, data.studentIds);
  const toFaculty = await loadSupervisorInScope(scope, data.toFacultyId);
  const studentIds = students.map((s) => s._id);

  const current = await SupervisorAssignment.find({ student: { $in: studentIds }, isActive: true, type: 'primary' });
  const withPrimary = new Set(current.map((a) => String(a.student)));
  const without = new Set(studentIds.map(String).filter((id) => !withPrimary.has(id)));
  if (without.size) {
    throw ApiError.badRequest(`These students have no primary supervisor yet (use assign instead): ${regNosOf(students, without).join(', ')}.`);
  }
  const sameSupervisor = new Set(current.filter((a) => String(a.faculty) === String(toFaculty._id)).map((a) => String(a.student)));
  if (sameSupervisor.size) {
    throw ApiError.badRequest(`Already supervised by this faculty member: ${regNosOf(students, sameSupervisor).join(', ')}.`);
  }
  // If the new supervisor is currently a co-supervisor, end that co role too (they become primary).
  const coRows = await SupervisorAssignment.find({ student: { $in: studentIds }, faculty: toFaculty._id, isActive: true, type: 'co' });

  const now = new Date();
  const results = [];
  for (const old of current) {
    // Order matters: end the old row first, because the unique index allows only one active primary.
    old.isActive = false;
    old.effectiveTo = now;
    old.endedBy = req.user._id;
    old.endReason = data.reason;
    await old.save();

    const co = coRows.find((c) => String(c.student) === String(old.student));
    if (co) {
      co.isActive = false;
      co.effectiveTo = now;
      co.endedBy = req.user._id;
      co.endReason = `Promoted to primary supervisor: ${data.reason}`;
      await co.save();
    }

    const next = await SupervisorAssignment.create({
      student: old.student,
      faculty: toFaculty._id,
      type: 'primary',
      effectiveFrom: now,
      assignedBy: req.user._id,
      reason: data.reason,
    });

    await logAudit({
      req,
      action: AUDIT_ACTIONS.ASSIGNMENT_REASSIGNED,
      entityType: 'SupervisorAssignment',
      entityId: next._id,
      before: { assignment: String(old._id), faculty: String(old.faculty) },
      after: { assignment: String(next._id), faculty: String(next.faculty) },
      reason: data.reason,
    });
    results.push(next._id);
  }
  return SupervisorAssignment.find({ _id: { $in: results } }).populate(POPULATE);
}

// Loads one assignment, but only if its student is inside the caller's scope (404 otherwise).
async function loadAssignmentInScope(scope, assignmentId) {
  const assignment = await SupervisorAssignment.findById(assignmentId);
  if (!assignment) throw ApiError.notFound('Assignment not found.');
  const visible = await StudentProfile.exists(withinScope(scope.studentFilter, { _id: assignment.student }));
  if (!visible) throw ApiError.notFound('Assignment not found.');
  return assignment;
}

// PATCH /assignments/:id/end: stop an assignment without a replacement.
async function endAssignment(scope, assignmentId, reason, req) {
  const assignment = await loadAssignmentInScope(scope, assignmentId);
  if (!assignment.isActive) throw ApiError.badRequest('This assignment has already ended.');
  assignment.isActive = false;
  assignment.effectiveTo = new Date();
  assignment.endedBy = req.user._id;
  assignment.endReason = reason;
  await assignment.save();
  await logAudit({
    req,
    action: AUDIT_ACTIONS.ASSIGNMENT_ENDED,
    entityType: 'SupervisorAssignment',
    entityId: assignment._id,
    before: { isActive: true },
    after: { isActive: false },
    reason,
  });
  return SupervisorAssignment.findById(assignment._id).populate(POPULATE);
}

// GET /assignments: assignments of students in scope (active by default; active=false for ended ones).
async function listAssignments(scope, q) {
  const visibleStudents = await StudentProfile.find(scope.studentFilter).distinct('_id');
  const filter = { student: { $in: visibleStudents }, isActive: q.active };
  if (q.studentId) filter.student = { $in: visibleStudents.filter((id) => String(id) === q.studentId) };
  if (q.facultyId) {
    const profile = await FacultyProfile.findById(q.facultyId).select('user');
    filter.faculty = profile ? profile.user : null; // unknown faculty -> empty list
  }
  const [items, total] = await Promise.all([
    SupervisorAssignment.find(filter).sort({ effectiveFrom: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate(POPULATE),
    SupervisorAssignment.countDocuments(filter),
  ]);
  return { items, total, page: q.page, limit: q.limit };
}

// GET /students/:studentId/assignments: the full history of one student, newest first.
async function historyForStudent(student) {
  return SupervisorAssignment.find({ student: student._id }).sort({ effectiveFrom: -1, createdAt: -1 }).populate(POPULATE);
}

// GET /assignments/unassigned: students in scope whose registration is approved
// but who have no active primary supervisor yet (the "ready for a supervisor" list).
async function listUnassigned(scope, q) {
  const assigned = await SupervisorAssignment.find({ isActive: true, type: 'primary' }).distinct('student');
  const approved = await approvedIntakeStudents();
  const filter = { _id: { $nin: assigned, $in: approved } };
  if (q.program) filter.program = q.program;
  if (q.semester) filter.semester = q.semester;
  const finalFilter = withinScope(scope.studentFilter, filter);
  const [items, total] = await Promise.all([
    StudentProfile.find(finalFilter)
      .sort({ regNo: 1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .populate([
        { path: 'user', select: 'name email' },
        { path: 'program', select: 'code name' },
      ]),
    StudentProfile.countDocuments(finalFilter),
  ]);
  return { items, total, page: q.page, limit: q.limit };
}

module.exports = { createAssignments, reassign, endAssignment, listAssignments, historyForStudent, listUnassigned };
