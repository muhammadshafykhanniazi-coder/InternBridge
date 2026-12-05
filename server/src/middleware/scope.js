const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { StudentProfile, FacultyProfile } = require('../models');
const { buildScope, withinScope } = require('../services/scopeService');

// Builds req.scope once per request: { type, studentFilter, facultyFilter }.
async function attachScope(req, res, next) {
  if (!req.user) throw ApiError.unauthorized();
  req.scope = await buildScope(req.user);
  next();
}

// Loads the student named in the URL, but only through the scope filter.
// "Not in your scope" and "does not exist" both answer 404, so a user cannot
// even learn that another student's record exists.
function loadStudentInScope(paramName = 'studentId') {
  return async function studentGuard(req, res, next) {
    const id = req.params[paramName];
    if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest('Invalid student id.');
    if (!req.scope) throw new Error('attachScope must run before loadStudentInScope');
    const student = await StudentProfile.findOne(withinScope(req.scope.studentFilter, { _id: id }));
    if (!student) throw ApiError.notFound('Student not found.');
    req.student = student;
    next();
  };
}

function loadFacultyInScope(paramName = 'facultyId') {
  return async function facultyGuard(req, res, next) {
    const id = req.params[paramName];
    if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest('Invalid faculty id.');
    if (!req.scope) throw new Error('attachScope must run before loadFacultyInScope');
    const faculty = await FacultyProfile.findOne(withinScope(req.scope.facultyFilter, { _id: id }));
    if (!faculty) throw ApiError.notFound('Faculty member not found.');
    req.faculty = faculty;
    next();
  };
}

// The design proposal names four guards. Because the scope filter already
// depends on the role (own / program / department / assigned), one guard does
// all four jobs. These aliases keep route code readable.
const verifyStudentOwnership = loadStudentInScope();
const verifyProgramScope = loadStudentInScope();
const verifyDepartmentScope = loadStudentInScope();
const verifyAssignedStudent = loadStudentInScope();

module.exports = {
  attachScope,
  loadStudentInScope,
  loadFacultyInScope,
  verifyStudentOwnership,
  verifyProgramScope,
  verifyDepartmentScope,
  verifyAssignedStudent,
};
