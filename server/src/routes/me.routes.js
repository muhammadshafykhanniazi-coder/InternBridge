const express = require('express');
const { authenticateAllowPasswordChange } = require('../middleware/authenticateUser');
const { anyAuthenticated } = require('../middleware/authorize');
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

module.exports = router;
