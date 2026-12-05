const express = require('express');
const { authenticateUser } = require('../middleware/authenticateUser');
const { authorizePermission } = require('../middleware/authorize');
const { attachScope } = require('../middleware/scope');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const { z, objectId } = require('../validators/common');
const siteLinkService = require('../services/siteLinkService');

const router = express.Router();
router.use(authenticateUser);

// Cancel a link (for example, it was sent to the wrong address).
router.delete('/:linkId', authorizePermission(P.SITELINKS_MANAGE), validate({ params: z.object({ linkId: objectId }) }), attachScope, async (req, res) => {
  res.json({ siteLink: await siteLinkService.revokeLink(req.scope, req.valid.params.linkId, req) });
});

module.exports = router;
