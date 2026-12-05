const express = require('express');
const env = require('../config/env');
const validate = require('../middleware/validate');
const { authenticateAllowPasswordChange } = require('../middleware/authenticateUser');
const { publicRoute, anyAuthenticated } = require('../middleware/authorize');
const { loginSchema, changePasswordSchema } = require('../validators/auth.validators');
const authService = require('../services/authService');
const { createLoginLimiter, withAttemptsLeft } = require('../middleware/loginLimiter');

const router = express.Router();

// At most LOGIN_MAX_ATTEMPTS failed logins (default 5) per IP, then a LOGIN_LOCK_MINUTES lock (default 2).
const loginLimiter = createLoginLimiter({
  limit: env.isTest ? 1000 : env.loginMaxAttempts,
  minutes: env.loginLockMinutes,
});

router.post(
  '/login',
  loginLimiter,
  publicRoute,
  validate({ body: loginSchema }),
  withAttemptsLeft(async (req, res) => {
    const { token, mustChangePassword, user } = await authService.login(req.body, req);
    res.json({ token, mustChangePassword, user: { id: user._id, name: user.name, email: user.email, role: user.roleCode } });
  })
);

// Allowed while the password is still temporary: this is how the student gets out of that state.
router.post(
  '/change-password',
  authenticateAllowPasswordChange,
  anyAuthenticated,
  validate({ body: changePasswordSchema }),
  async (req, res) => {
    const { token } = await authService.changePassword(req.user._id, req.body, req);
    res.json({ token, message: 'Password changed. Other sessions have been signed out.' });
  }
);

router.post('/logout', authenticateAllowPasswordChange, anyAuthenticated, async (req, res) => {
  await authService.logout(req.user._id, req);
  res.status(204).end();
});

module.exports = router;
