const express = require('express');
const { authenticateAllowPasswordChange, authenticateUser } = require('../middleware/authenticateUser');
const { anyAuthenticated, authorizePermission } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const { ownProfileSchema } = require('../validators/student.validators');
const studentService = require('../services/studentService');
const deadlineService = require('../services/deadlineService');
const ApiError = require('../utils/ApiError');
const { StudentProfile, FacultyProfile } = require('../models');
const { ROLES } = require('../constants/roles');

const router = express.Router();

// The React app calls this after login to learn the role, permissions and
// whether the password must be changed. It builds menus from `permissions`.
router.get('/', authenticateAllowPasswordChange, anyAuthenticated, async (req, res) => {
  const user = req.user;
  let profile = null;
  if (user.roleCode === ROLES.STUDENT) {
    profile = await StudentProfile.findOne({ user: user._id }).populate('program', 'code name');
  } else if (user.roleCode === ROLES.FACULTY_SUPERVISOR) {
    profile = await FacultyProfile.findOne({ user: user._id }).populate('program', 'code name');
  }
  res.json({
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.roleCode,
      roleName: user.role.name,
      scopeType: user.role.scopeType,
      program: user.program,
      department: user.department,
      mustChangePassword: user.mustChangePassword,
    },
    permissions: [...req.permissions].sort(),
    profile,
  });
});

// A student updates their own personal details. Academic fields are refused by the validator.
router.patch('/profile', authenticateUser, authorizePermission(P.PROFILE_UPDATE_OWN), validate({ body: ownProfileSchema }), async (req, res) => {
  res.json({ profile: await studentService.updateOwnProfile(req.user._id, req.body, req) });
});

// A student's deadlines, with their personal date (extensions included) and whether it is locked.
router.get('/deadlines', authenticateUser, authorizePermission(P.DOCUMENTS_READ_OWN), async (req, res) => {
  const student = await StudentProfile.findOne({ user: req.user._id });
  if (!student) throw ApiError.notFound('Student profile not found.');
  res.json({ deadlines: await deadlineService.deadlinesForStudent(student) });
});

module.exports = router;
