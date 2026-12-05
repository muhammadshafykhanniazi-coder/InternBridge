const express = require('express');

const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/me', require('./me.routes'));
router.use('/users', require('./users.routes'));
router.use('/academics', require('./academics.routes'));
router.use('/students', require('./students.routes'));
router.use('/faculty', require('./faculty.routes'));
router.use('/committees', require('./committees.routes'));
router.use('/assignments', require('./assignments.routes'));
router.use('/submissions', require('./submissions.routes'));
router.use('/deadlines', require('./deadlines.routes'));
const marking = require('./marking.routes');
router.use('/marking-policy', marking.policyRouter);
router.use('/evaluations', marking.evaluationsRouter);
router.use('/marks', marking.marksRouter);
router.use('/site-links', require('./siteLinks.routes'));
router.use('/site-eval', require('./siteEval.routes'));
router.use('/opportunities', require('./opportunities.routes'));
const { analyticsRouter, auditRouter } = require('./analytics.routes');
router.use('/analytics', analyticsRouter);
router.use('/audit', auditRouter);

module.exports = router;
