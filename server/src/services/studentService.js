const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { StudentProfile, User, Program } = require('../models');
const { withinScope } = require('./scopeService');
const { logAudit, AUDIT_ACTIONS } = require('./auditService');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const LIST_POPULATE = [
  { path: 'user', select: 'name email status' },
  { path: 'program', select: 'code name' },
  { path: 'department', select: 'code name' },
];

async function listStudents(scopeFilter, q) {
  const filter = {};
  if (q.program) filter.program = q.program;
  if (q.department) filter.department = q.department;
  if (q.semester) filter.semester = q.semester;
  if (q.section) filter.section = q.section.toUpperCase();
  if (q.internshipStatus) filter.internshipStatus = q.internshipStatus;
  if (q.search) {
    // Search by registration number or by the student's name/email (which live on User).
    const rx = new RegExp(escapeRegex(q.search), 'i');
    const userIds = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id');
    filter.$or = [{ regNo: rx }, { user: { $in: userIds } }];
  }
  const finalFilter = withinScope(scopeFilter, filter);
  const [items, total] = await Promise.all([
    StudentProfile.find(finalFilter).sort({ regNo: 1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate(LIST_POPULATE),
    StudentProfile.countDocuments(finalFilter),
  ]);
  return { items, total, page: q.page, limit: q.limit };
}

async function getStudentDetail(student) {
  return StudentProfile.findById(student._id).populate(LIST_POPULATE);
}

// Staff-only change of academic fields (regNo, program, semester, section).
async function updateAcademic(student, changes, req) {
  const before = { regNo: student.regNo, program: String(student.program), semester: student.semester, section: student.section };
  const { reason, ...fields } = changes;

  if (fields.program && String(fields.program) !== String(student.program)) {
    if (!mongoose.isValidObjectId(fields.program)) throw ApiError.badRequest('Unknown program.');
    const program = await Program.findById(fields.program);
    if (!program || !program.isActive) throw ApiError.badRequest('Unknown program.');
    student.program = program._id;
    student.department = program.department;
    // Keep the login record in step, because Step 1's scope links live there too.
    await User.updateOne({ _id: student.user }, { program: program._id, department: program.department });
  }
  if (fields.regNo) student.regNo = fields.regNo;
  if (fields.semester) student.semester = fields.semester;
  if (fields.section) student.section = fields.section;
  await student.save();

  const after = { regNo: student.regNo, program: String(student.program), semester: student.semester, section: student.section };
  await logAudit({ req, action: AUDIT_ACTIONS.STUDENT_ACADEMIC_UPDATED, entityType: 'StudentProfile', entityId: student._id, before, after, reason });
  return getStudentDetail(student);
}

// A student editing their own personal fields. Academic fields are not accepted here (the validator refuses them).
async function updateOwnProfile(userId, fields, req) {
  const profile = await StudentProfile.findOne({ user: userId });
  if (!profile) throw ApiError.notFound('Student profile not found.');
  const before = {};
  Object.keys(fields).forEach((k) => {
    before[k] = profile[k];
    profile[k] = fields[k];
  });
  await profile.save();
  await logAudit({ req, action: AUDIT_ACTIONS.STUDENT_PROFILE_UPDATED, entityType: 'StudentProfile', entityId: profile._id, before, after: fields });
  return profile;
}

module.exports = { listStudents, getStudentDetail, updateAcademic, updateOwnProfile };
