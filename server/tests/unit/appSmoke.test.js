// Requests that are rejected before any database call, so they run without MongoDB.
process.env.NODE_ENV = 'test';
const request = require('supertest');
const { createApp } = require('../../src/app');

const app = createApp();

describe('app smoke tests (no database needed)', () => {
  test('health check answers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });

  test('unknown route gives 404 in the standard error format', async () => {
    const res = await request(app).get('/api/v1/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  test('login with an invalid body gives 400 with field details', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toEqual(expect.arrayContaining(['body.email', 'body.password']));
  });

  test('broken JSON gives 400, not a crash', async () => {
    const res = await request(app).post('/api/v1/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(res.status).toBe(400);
  });

  test.each(['/api/v1/me', '/api/v1/users', '/api/v1/academics/programs'])('%s without a token gives 401', async (path) => {
    const res = await request(app).get(path);
    expect(res.status).toBe(401);
  });

  test('a forged token gives 401', async () => {
    const res = await request(app).get('/api/v1/users').set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
  });

  test('security headers are set and Express is not advertised', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
