const express = require('express');
const request = require('supertest');
const ApiError = require('../../src/utils/ApiError');
const { errorHandler } = require('../../src/middleware/errorHandler');
const { createLoginLimiter, withAttemptsLeft } = require('../../src/middleware/loginLimiter');

// A tiny app with the same limiter as /auth/login: the password "right" works, anything else fails.
function makeApp(limit = 3) {
  const app = express();
  app.use(express.json());
  app.post(
    '/login',
    createLoginLimiter({ limit, minutes: 2 }),
    withAttemptsLeft(async (req, res) => {
      if (req.body.password !== 'right') throw ApiError.unauthorized('Email or password is incorrect.');
      res.json({ ok: true });
    })
  );
  app.use(errorHandler);
  return app;
}

describe('login attempts and 2-minute lock', () => {
  test('each failure says how many attempts are left, then the IP is locked with a countdown', async () => {
    const app = makeApp(3);
    const left = [];
    for (let i = 0; i < 3; i += 1) {
      const res = await request(app).post('/login').send({ password: 'wrong' });
      expect(res.status).toBe(401);
      left.push(res.body.error.attemptsLeft);
    }
    expect(left).toEqual([2, 1, 0]);

    const locked = await request(app).post('/login').send({ password: 'right' }); // even the right password waits
    expect(locked.status).toBe(429);
    expect(locked.body.error.code).toBe('TOO_MANY_REQUESTS');
    expect(locked.body.error.message).toBe('Too many failed login attempts. Try again in 2 minutes.');
    expect(locked.body.error.retryAfter).toBeGreaterThan(100);
    expect(locked.body.error.retryAfter).toBeLessThanOrEqual(120);
    expect(locked.headers['retry-after']).toBe(String(locked.body.error.retryAfter));
  });

  test('successful logins do not use up attempts', async () => {
    const app = makeApp(2);
    for (let i = 0; i < 4; i += 1) expect((await request(app).post('/login').send({ password: 'right' })).status).toBe(200);
    const res = await request(app).post('/login').send({ password: 'wrong' });
    expect(res.body.error.attemptsLeft).toBe(1);
  });
});
