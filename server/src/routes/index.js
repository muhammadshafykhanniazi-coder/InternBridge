const express = require('express');

const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/me', require('./me.routes'));
router.use('/users', require('./users.routes'));
router.use('/academics', require('./academics.routes'));

module.exports = router;
