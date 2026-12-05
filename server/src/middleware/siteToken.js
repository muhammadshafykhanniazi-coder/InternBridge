const { tagGuard } = require('./authorize');
const { StudentProfile } = require('../models');
const { resolveToken } = require('../services/siteLinkService');

// The Site Supervisor's "login": the token in the URL. Tagged as an authorization
// guard, so the deny-by-default route test accepts these routes.
// Sets req.siteLink and req.student (the one student this link is for).
const verifySiteSupervisorToken = tagGuard(
  async function siteTokenGuard(req, res, next) {
    const link = await resolveToken(req.params.token);
    link.lastOpenedAt = new Date();
    await link.save();
    req.siteLink = link;
    req.student = await StudentProfile.findById(link.student).populate([
      { path: 'user', select: 'name' },
      { path: 'program', select: 'code name' },
    ]);
    next();
  },
  'site_token',
  null
);

module.exports = { verifySiteSupervisorToken };
