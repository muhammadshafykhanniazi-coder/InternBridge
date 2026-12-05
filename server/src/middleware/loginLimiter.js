const rateLimit = require('express-rate-limit');

// Limits FAILED logins per IP address (a successful login does not count).
// After `limit` failures the IP is locked for `minutes`; the window starts at the first failure.
// - Every failed login answer carries error.attemptsLeft, so the page can say "3 attempts left".
// - The lock answer is 429 with error.retryAfter (seconds), so the page can count down.
function createLoginLimiter({ limit, minutes }) {
  const windowMs = minutes * 60 * 1000;
  return rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler(req, res) {
      const retryAfter = Math.max(1, Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000));
      res.set('Retry-After', String(retryAfter));
      res.status(429).json({
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: `Too many failed login attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
          retryAfter,
        },
      });
    },
  });
}

// Wrap the login handler: a failed attempt gets attemptsLeft added to its error.
function withAttemptsLeft(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (err) {
      if (req.rateLimit && err && typeof err === 'object') {
        // This request already counts, so remaining is what is left after it.
        err.attemptsLeft = req.rateLimit.remaining;
      }
      throw err;
    }
  };
}

module.exports = { createLoginLimiter, withAttemptsLeft };
