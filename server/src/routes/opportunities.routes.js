const express = require('express');
const { authenticateUser } = require('../middleware/authenticateUser');
const { authorizePermission } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const v = require('../validators/opportunity.validators');
const service = require('../services/opportunityService');
const { uploadSingleFile, filePath } = require('../utils/storage');
const ApiError = require('../utils/ApiError');

const router = express.Router();
router.use(authenticateUser);

const canManage = (req) => req.permissions.has(P.OPPORTUNITIES_MANAGE);

router.get('/', authorizePermission(P.OPPORTUNITIES_READ, P.OPPORTUNITIES_MANAGE), validate({ query: v.listOpportunitiesQuery }), async (req, res) => {
  res.json({ opportunities: await service.listOpportunities(req.user, canManage(req), req.valid.query) });
});

// The poster image. Same visibility rules as the list.
router.get(
  '/:opportunityId/poster',
  authorizePermission(P.OPPORTUNITIES_READ, P.OPPORTUNITIES_MANAGE),
  validate({ params: v.opportunityParams }),
  async (req, res) => {
    const opp = await service.loadVisible(req.valid.params.opportunityId, req.user, canManage(req));
    if (!opp.poster?.key) throw ApiError.notFound('This opportunity has no poster.');
    res.type(opp.poster.mimeType);
    await new Promise((resolve, reject) => {
      res.sendFile(filePath(opp.poster.key), (err) => (err ? reject(ApiError.notFound('Poster not found.')) : resolve()));
    });
  }
);

// Internship Incharge: post a link (and optional poster image in the "file" field).
router.post('/', authorizePermission(P.OPPORTUNITIES_MANAGE), uploadSingleFile, validate({ body: v.createOpportunitySchema }), async (req, res) => {
  res.status(201).json({ opportunity: await service.createOpportunity(req.body, req.file, req) });
});

router.patch(
  '/:opportunityId',
  authorizePermission(P.OPPORTUNITIES_MANAGE),
  uploadSingleFile,
  validate({ params: v.opportunityParams, body: v.updateOpportunitySchema }),
  async (req, res) => {
    res.json({ opportunity: await service.updateOpportunity(req.valid.params.opportunityId, req.body, req.file, req) });
  }
);

module.exports = router;
