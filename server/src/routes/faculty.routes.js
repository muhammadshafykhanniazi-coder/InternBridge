const express = require('express');
const { authenticateUser } = require('../middleware/authenticateUser');
const { authorizePermission } = require('../middleware/authorize');
const { attachScope, loadFacultyInScope } = require('../middleware/scope');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const v = require('../validators/student.validators');
const facultyService = require('../services/facultyService');

const router = express.Router();
router.use(authenticateUser);

// Faculty list with each supervisor's assigned-student count (workload).
router.get('/', authorizePermission(P.ASSIGNMENTS_READ), validate({ query: v.listFacultyQuery }), attachScope, async (req, res) => {
  res.json(await facultyService.listFaculty(req.scope.facultyFilter, req.valid.query));
});

router.get(
  '/:facultyId',
  authorizePermission(P.ASSIGNMENTS_READ),
  validate({ params: v.facultyParams }),
  attachScope,
  loadFacultyInScope(),
  async (req, res) => {
    res.json({ faculty: await facultyService.getFacultyDetail(req.faculty) });
  }
);

module.exports = router;
