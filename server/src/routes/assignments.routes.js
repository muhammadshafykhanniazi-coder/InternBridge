const express = require('express');
const { authenticateUser } = require('../middleware/authenticateUser');
const { authorizePermission } = require('../middleware/authorize');
const { attachScope } = require('../middleware/scope');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const v = require('../validators/assignment.validators');
const assignmentService = require('../services/assignmentService');

const router = express.Router();
router.use(authenticateUser);

// Reading: Program Incharge, Internship Incharge and HOD (each limited by scope).
router.get('/', authorizePermission(P.ASSIGNMENTS_READ), validate({ query: v.listAssignmentsQuery }), attachScope, async (req, res) => {
  res.json(await assignmentService.listAssignments(req.scope, req.valid.query));
});

// Declared before "/:assignmentId" routes so "unassigned" is never read as an id.
router.get('/unassigned', authorizePermission(P.ASSIGNMENTS_READ), validate({ query: v.unassignedQuery }), attachScope, async (req, res) => {
  res.json(await assignmentService.listUnassigned(req.scope, req.valid.query));
});

// Writing: only roles with assignments:manage (the Program Incharge).
router.post('/', authorizePermission(P.ASSIGNMENTS_MANAGE), validate({ body: v.createAssignmentSchema }), attachScope, async (req, res) => {
  res.status(201).json({ assignments: await assignmentService.createAssignments(req.scope, req.body, req) });
});

router.post('/reassign', authorizePermission(P.ASSIGNMENTS_MANAGE), validate({ body: v.reassignSchema }), attachScope, async (req, res) => {
  res.json({ assignments: await assignmentService.reassign(req.scope, req.body, req) });
});

router.patch(
  '/:assignmentId/end',
  authorizePermission(P.ASSIGNMENTS_MANAGE),
  validate({ params: v.assignmentParams, body: v.endAssignmentSchema }),
  attachScope,
  async (req, res) => {
    res.json({ assignment: await assignmentService.endAssignment(req.scope, req.valid.params.assignmentId, req.body.reason, req) });
  }
);

module.exports = router;
