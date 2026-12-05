const request = require('supertest');
const { createApp } = require('../../src/app');
const { startDB, clearDB, stopDB } = require('../helpers/db');
const { buildWorld, loginAs, makeUser, PASSWORD } = require('../helpers/factory');
const { AuditLog, User } = require('../../src/models');
const { ROLES } = require('../../src/constants/roles');

const app = createApp();
let world;

beforeAll(startDB, 120000);
afterAll(stopDB);
beforeEach(async () => {
  await clearDB();
  world = await buildWorld();
});

describe('POST /auth/login', () => {
  test('correct email and password returns a token', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'student@university.edu.pk', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.role).toBe('student');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('wrong password and unknown email give the same 401 message', async () => {
    const wrong = await request(app).post('/api/v1/auth/login').send({ email: 'student@university.edu.pk', password: 'Nope@1234' });
    const unknown = await request(app).post('/api/v1/auth/login').send({ email: 'ghost@university.edu.pk', password: 'Nope@1234' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  test('inactive users cannot log in', async () => {
    await makeUser({ roleCode: ROLES.COMMITTEE, email: 'old@university.edu.pk', status: 'inactive' });
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'old@university.edu.pk', password: PASSWORD });
    expect(res.status).toBe(401);
  });

  test('failed and successful logins are audited (acceptance test 18)', async () => {
    await request(app).post('/api/v1/auth/login').send({ email: 'student@university.edu.pk', password: 'Nope@1234' });
    await loginAs(app, 'student@university.edu.pk');
    const actions = (await AuditLog.find({ entityId: world.users.student._id })).map((a) => a.action);
    expect(actions).toEqual(expect.arrayContaining(['auth.login_failed', 'auth.login_success']));
  });
});

describe('authentication on protected routes (acceptance test 17)', () => {
  test('no token gives 401', async () => {
    const res = await request(app).get('/api/v1/me');
    expect(res.status).toBe(401);
  });

  test('a forged token gives 401', async () => {
    const res = await request(app).get('/api/v1/me').set('Authorization', 'Bearer not.a.real.token');
    expect(res.status).toBe(401);
  });

  test('GET /me returns role and permissions but never the password hash', async () => {
    const token = await loginAs(app, 'hod@university.edu.pk');
    const res = await request(app).get('/api/v1/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('hod');
    expect(res.body.permissions).toContain('analytics:read');
    expect(res.body.permissions).not.toContain('users:manage');
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  });

  test('deactivating a user ends their session immediately', async () => {
    const token = await loginAs(app, 'committee@university.edu.pk');
    await User.updateOne({ _id: world.users.committee._id }, { status: 'inactive' });
    const res = await request(app).get('/api/v1/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});

describe('temporary password flow', () => {
  beforeEach(async () => {
    await makeUser({ roleCode: ROLES.STUDENT, email: 'new@university.edu.pk', program: world.programs.bscs, mustChangePassword: true });
  });

  test('login tells the app a password change is required', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'new@university.edu.pk', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.mustChangePassword).toBe(true);
  });

  test('other routes answer 403 PASSWORD_CHANGE_REQUIRED until the password is changed', async () => {
    const token = await loginAs(app, 'new@university.edu.pk');
    const blocked = await request(app).get('/api/v1/academics/programs').set('Authorization', `Bearer ${token}`);
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('PASSWORD_CHANGE_REQUIRED');

    const me = await request(app).get('/api/v1/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.mustChangePassword).toBe(true);
  });

  test('changing the password unlocks the account and signs out the old token', async () => {
    const oldToken = await loginAs(app, 'new@university.edu.pk');
    const change = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${oldToken}`)
      .send({ currentPassword: PASSWORD, newPassword: 'Brand@New99' });
    expect(change.status).toBe(200);

    const oldUse = await request(app).get('/api/v1/me').set('Authorization', `Bearer ${oldToken}`);
    expect(oldUse.status).toBe(401);

    const newUse = await request(app).get('/api/v1/me').set('Authorization', `Bearer ${change.body.token}`);
    expect(newUse.status).toBe(200);
    expect(newUse.body.user.mustChangePassword).toBe(false);

    const audit = await AuditLog.findOne({ action: 'auth.password_changed' });
    expect(audit).not.toBeNull();
  });

  test('wrong current password is refused', async () => {
    const token = await loginAs(app, 'new@university.edu.pk');
    const res = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'Wrong@1234', newPassword: 'Brand@New99' });
    expect(res.status).toBe(400);
  });

  test('weak new password is refused', async () => {
    const token = await loginAs(app, 'new@university.edu.pk');
    const res = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: PASSWORD, newPassword: 'weak' });
    expect(res.status).toBe(400);
  });
});

describe('logout', () => {
  test('the token stops working after logout', async () => {
    const token = await loginAs(app, 'student@university.edu.pk');
    const out = await request(app).post('/api/v1/auth/logout').set('Authorization', `Bearer ${token}`);
    expect(out.status).toBe(204);
    const after = await request(app).get('/api/v1/me').set('Authorization', `Bearer ${token}`);
    expect(after.status).toBe(401);
  });
});

describe('Student and Staff tabs on the login page', () => {
  const login = (body) => request(app).post('/api/v1/auth/login').send({ password: PASSWORD, ...body });

  test('a student signs in on the Student tab but not on the Staff tab', async () => {
    expect((await login({ email: 'student@university.edu.pk', portal: 'student' })).status).toBe(200);
    const staffTab = await login({ email: 'student@university.edu.pk', portal: 'staff', role: 'hod' });
    expect(staffTab.status).toBe(403);
    expect(staffTab.body.error.code).toBe('WRONG_PORTAL');
    expect(staffTab.body.error.message).toMatch(/Student tab/);
    expect(staffTab.body.token).toBeUndefined();
  });

  test('staff cannot sign in on the Student tab', async () => {
    const res = await login({ email: 'hod@university.edu.pk', portal: 'student' });
    expect(res.status).toBe(403);
    expect(res.body.error.message).toMatch(/Staff tab/);
  });

  test('on the Staff tab the chosen role must be the account role', async () => {
    expect((await login({ email: 'hod@university.edu.pk', portal: 'staff', role: 'hod' })).status).toBe(200);
    expect((await login({ email: 'pi@university.edu.pk', portal: 'staff', role: 'program_incharge' })).status).toBe(200);
    const wrongRole = await login({ email: 'hod@university.edu.pk', portal: 'staff', role: 'internship_incharge' });
    expect(wrongRole.status).toBe(403);
    expect(wrongRole.body.error.message).toMatch(/not registered as Internship Incharge/);
    const entry = await AuditLog.findOne({ action: 'auth.login_failed', entityId: world.users.hod._id });
    expect(entry.reason).toMatch(/staff/);
  });

  test('the Staff tab needs a role, and the role list has no student', async () => {
    expect((await login({ email: 'hod@university.edu.pk', portal: 'staff' })).status).toBe(400);
    expect((await login({ email: 'student@university.edu.pk', portal: 'staff', role: 'student' })).status).toBe(400);
    expect((await login({ email: 'student@university.edu.pk', portal: 'student', role: 'hod' })).status).toBe(400);
  });

  test('a wrong password on the wrong tab still says only "incorrect", so roles are not revealed', async () => {
    const res = await login({ email: 'hod@university.edu.pk', password: 'Nope@1234', portal: 'student' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Email or password is incorrect.');
  });
});
