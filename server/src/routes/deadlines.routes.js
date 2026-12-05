const express = require('express');
const { authenticateUser } = require('../middleware/authenticateUser');
const { authorizePermission } = require('../middleware/authorize');
const { attachScope } = require('../middleware/scope');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const v = require('../validators/submission.validators');
const deadlineService = require('../services/deadlineService');

const router = express.Router();
router.use(authenticateUser);

// Staff list of deadlines (students use GET /me/deadlines, which shows their own dates).
router.get('/', authorizePermission(P.DEADLINES_MANAGE, P.DOCUMENTS_READ), validate({ query: v.listDeadlinesQuery }), async (req, res) => {
  res.json({ deadlines: await deadlineService.listDeadlines(req.valid.query) });
});

router.post('/', authorizePermission(P.DEADLINES_MANAGE), validate({ body: v.createDeadlineSchema }), async (req, res) => {
  res.status(201).json({ deadline: await deadlineService.createDeadline(req.body, req) });
});

// Move the due date for everyone. Moving it later unlocks editing again.
router.patch(
  '/:deadlineId',
  authorizePermission(P.DEADLINES_MANAGE),
  validate({ params: v.deadlineParams, body: v.changeDeadlineSchema }),
  async (req, res) => {
    res.json({ deadline: await deadlineService.changeDeadline(req.valid.params.deadlineId, req.body, req) });
  }
);

// Extra time for one student only.
router.post(
  '/:deadlineId/extensions',
  authorizePermission(P.DEADLINES_MANAGE),
  validate({ params: v.deadlineParams, body: v.extendForStudentSchema }),
  attachScope,
  async (req, res) => {
    res.json({ deadline: await deadlineService.extendForStudent(req.valid.params.deadlineId, req.body, req.scope, req) });
  }
);

module.exports = router;
