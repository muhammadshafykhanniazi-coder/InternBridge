// Marking routes that are not tied to one student URL:
//   /marking-policy, /evaluations/:id/finalize, /evaluations/:id/corrections, /marks
const express = require('express');
const { authenticateUser } = require('../middleware/authenticateUser');
const { authorizePermission } = require('../middleware/authorize');
const { attachScope } = require('../middleware/scope');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const v = require('../validators/marking.validators');
const markingService = require('../services/markingService');

// Three small routers, each mounted on its own path in routes/index.js.
// (A router mounted on "/" with router.use(authenticateUser) would answer 401 for every unknown URL.)
const policyRouter = express.Router();
const evaluationsRouter = express.Router();
const marksRouter = express.Router();
[policyRouter, evaluationsRouter, marksRouter].forEach((r) => r.use(authenticateUser));

policyRouter.get('/', authorizePermission(P.POLICY_READ, P.MARKS_READ, P.MARKS_READ_OWN), async (req, res) => {
  res.json({ policy: await markingService.getActivePolicy() });
});

policyRouter.put('/', authorizePermission(P.POLICY_MANAGE), validate({ body: v.policySchema }), async (req, res) => {
  res.json({ policy: await markingService.changePolicy(req.body, req) });
});

async function loadEvaluation(req, res, next) {
  req.evaluation = await markingService.loadInScope(req.scope, req.valid.params.evaluationId);
  next();
}

evaluationsRouter.post(
  '/:evaluationId/finalize',
  authorizePermission(P.MARKS_AWARD_COMMITTEE, P.MARKS_AWARD_INCHARGE, P.MARKS_AWARD_FACULTY),
  validate({ params: v.evaluationParams }),
  attachScope,
  loadEvaluation,
  async (req, res) => {
    res.json({ evaluation: await markingService.finalize(req.evaluation, req.user, req) });
  }
);

evaluationsRouter.post(
  '/:evaluationId/corrections',
  authorizePermission(P.MARKS_CORRECT),
  validate({ params: v.evaluationParams, body: v.correctionSchema }),
  attachScope,
  loadEvaluation,
  async (req, res) => {
    res.json({ evaluation: await markingService.correct(req.evaluation, req.body, req) });
  }
);

marksRouter.get('/', authorizePermission(P.MARKS_READ), validate({ query: v.listResultsQuery }), attachScope, async (req, res) => {
  res.json(await markingService.listResults(req.scope, req.valid.query));
});

module.exports = { policyRouter, evaluationsRouter, marksRouter };
