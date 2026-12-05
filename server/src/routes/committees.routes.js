const express = require('express');
const { authenticateUser } = require('../middleware/authenticateUser');
const { authorizePermission } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const v = require('../validators/committee.validators');
const committeeService = require('../services/committeeService');

const router = express.Router();
router.use(authenticateUser);

// Committees decide which programs each committee member can see, so only users:manage (Incharge) edits them.
router.get('/', authorizePermission(P.USERS_MANAGE), async (req, res) => {
  res.json({ items: await committeeService.listCommittees() });
});

router.post('/', authorizePermission(P.USERS_MANAGE), validate({ body: v.createCommitteeSchema }), async (req, res) => {
  res.status(201).json({ committee: await committeeService.createCommittee(req.body, req) });
});

router.patch(
  '/:committeeId',
  authorizePermission(P.USERS_MANAGE),
  validate({ params: v.committeeParams, body: v.updateCommitteeSchema }),
  async (req, res) => {
    res.json({ committee: await committeeService.updateCommittee(req.valid.params.committeeId, req.body, req) });
  }
);

module.exports = router;
