const express = require('express');
const { authenticateUser } = require('../middleware/authenticateUser');
const { authorizePermission } = require('../middleware/authorize');
const { attachScope } = require('../middleware/scope');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const { auditQuery } = require('../validators/analytics.validators');
const analyticsService = require('../services/analyticsService');
const auditQueryService = require('../services/auditQueryService');

// Two routers so neither answers 401 for unknown URLs (same reason as marking.routes.js).
const analyticsRouter = express.Router();
const auditRouter = express.Router();
[analyticsRouter, auditRouter].forEach((r) => r.use(authenticateUser));

// HOD, Program Incharge, Internship Incharge. Counts only students in the caller's scope.
analyticsRouter.get('/overview', authorizePermission(P.ANALYTICS_READ), attachScope, async (req, res) => {
  res.json(await analyticsService.overview(req.scope));
});

// Internship Incharge (everything) and HOD (their department). Read only: there is no write route.
auditRouter.get('/', authorizePermission(P.AUDIT_READ), validate({ query: auditQuery }), attachScope, async (req, res) => {
  res.json(await auditQueryService.listAudit(req.scope, req.valid.query));
});

auditRouter.get('/actions', authorizePermission(P.AUDIT_READ), attachScope, async (req, res) => {
  res.json({ actions: await auditQueryService.actionNames(req.scope) });
});

module.exports = { analyticsRouter, auditRouter };
