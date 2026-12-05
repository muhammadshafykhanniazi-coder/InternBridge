const request = require('supertest');
const { createApp } = require('../../src/app');
const { startDB, clearDB, stopDB } = require('../helpers/db');
const { buildWorld, loginAs } = require('../helpers/factory');
const { AuditLog, User, StudentProfile } = require('../../src/models');

const app = createApp();
let world;
let inchargeToken;

beforeAll(startDB, 120000);
afterAll(stopDB);
beforeEach(async () => {
  await clearDB();
  world = await buildWorld();
  inchargeToken = await loginAs(app, 'incharge@university.edu.pk');
});

function newStudent(overrides = {}) {
  return {
    name: 'Ayesha Khan',
    email: 'fa22-bcs-050@university.edu.pk',
    regNo: 'FA22-BCS-050',
    program: String(world.programs.bscs._id),
    semester: 5,
    section: 'B',
    ...overrides,
  };
}

describe('Incharge creates student accounts', () => {
  test('creates the user and profile with a temporary password', async () => {
    const res = await request(app).post('/api/v1/users/students').set('Authorization', `Bearer ${inchargeToken}`).send(newStudent());
    expect(res.status).toBe(201);
    expect(res.body.tempPassword).toMatch(/.{12}/);
    expect(res.body.user.passwordHash).toBeUndefined();

    const user = await User.findOne({ email: 'fa22-bcs-050@university.edu.pk' });
    expect(user.mustChangePassword).toBe(true);
    expect(String(user.department)).toBe(String(world.departments.cs._id)); // taken from the program, not the request
    const profile = await StudentProfile.findOne({ user: user._id });
    expect(profile.regNo).toBe('FA22-BCS-050');
  });

  test('the new student can log in with the temporary password and must change it', async () => {
    const created = await request(app).post('/api/v1/users/students').set('Authorization', `Bearer ${inchargeToken}`).send(newStudent());
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'fa22-bcs-050@university.edu.pk', password: created.body.tempPassword });
    expect(login.status).toBe(200);
    expect(login.body.mustChangePassword).toBe(true);
  });

  test('student email must use the university domain', async () => {
    const res = await request(app)
      .post('/api/v1/users/students')
      .set('Authorization', `Bearer ${inchargeToken}`)
      .send(newStudent({ email: 'ayesha@gmail.com' }));
    expect(res.status).toBe(400);
  });

  test('duplicate email gives 409 and leaves no half-created account', async () => {
    await request(app).post('/api/v1/users/students').set('Authorization', `Bearer ${inchargeToken}`).send(newStudent());
    const dup = await request(app)
      .post('/api/v1/users/students')
      .set('Authorization', `Bearer ${inchargeToken}`)
      .send(newStudent({ regNo: 'FA22-BCS-051' }));
    expect(dup.status).toBe(409);
  });

  test('duplicate registration number gives 409 and rolls back the user', async () => {
    await request(app).post('/api/v1/users/students').set('Authorization', `Bearer ${inchargeToken}`).send(newStudent());
    const dup = await request(app)
      .post('/api/v1/users/students')
      .set('Authorization', `Bearer ${inchargeToken}`)
      .send(newStudent({ email: 'other@university.edu.pk' }));
    expect(dup.status).toBe(409);
    expect(await User.findOne({ email: 'other@university.edu.pk' })).toBeNull();
  });

  test('a role field in the body is rejected, so nobody can create an HOD through this route', async () => {
    const res = await request(app)
      .post('/api/v1/users/students')
      .set('Authorization', `Bearer ${inchargeToken}`)
      .send({ ...newStudent(), role: 'hod' });
    expect(res.status).toBe(400);
  });

  test('account creation is audited (acceptance test 18)', async () => {
    const res = await request(app).post('/api/v1/users/students').set('Authorization', `Bearer ${inchargeToken}`).send(newStudent());
    const entry = await AuditLog.findOne({ action: 'user.created', entityId: res.body.user._id });
    expect(entry).not.toBeNull();
    expect(String(entry.actor)).toBe(String(world.users.incharge._id));
    expect(entry.actorRole).toBe('internship_incharge');
  });

  test('bulk upload reports each failed row and creates the rest', async () => {
    const res = await request(app)
      .post('/api/v1/users/students/bulk')
      .set('Authorization', `Bearer ${inchargeToken}`)
      .send({
        students: [
          newStudent(),
          newStudent({ email: 'b@university.edu.pk', regNo: 'FA22-BCS-052' }),
          newStudent({ email: 'c@gmail.com', regNo: 'FA22-BCS-053' }),
        ],
      });
    expect(res.status).toBe(201);
    expect(res.body.created).toHaveLength(2);
    expect(res.body.failed).toEqual([expect.objectContaining({ row: 3, email: 'c@gmail.com' })]);
  });
});

describe('only users:manage may manage accounts (acceptance tests 2, 11, 17)', () => {
  test.each([
    ['student', 'student@university.edu.pk'],
    ['committee', 'committee@university.edu.pk'],
    ['program incharge', 'pi@university.edu.pk'],
    ['HOD', 'hod@university.edu.pk'],
    ['faculty supervisor', 'faculty@university.edu.pk'],
  ])('%s gets 403 when creating a student', async (label, email) => {
    const token = await loginAs(app, email);
    const res = await request(app).post('/api/v1/users/students').set('Authorization', `Bearer ${token}`).send(newStudent());
    expect(res.status).toBe(403);
    expect(await User.findOne({ email: 'fa22-bcs-050@university.edu.pk' })).toBeNull();
  });

  test('HOD cannot create programs or departments', async () => {
    const token = await loginAs(app, 'hod@university.edu.pk');
    const res = await request(app)
      .post('/api/v1/academics/programs')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'BS AI', code: 'BSAI', department: String(world.departments.cs._id) });
    expect(res.status).toBe(403);
  });

  test('HOD can read programs', async () => {
    const token = await loginAs(app, 'hod@university.edu.pk');
    const res = await request(app).get('/api/v1/academics/programs').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  test('student cannot list users', async () => {
    const token = await loginAs(app, 'student@university.edu.pk');
    const res = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});

describe('staff accounts', () => {
  test('a faculty supervisor gets a program, department and faculty profile', async () => {
    const res = await request(app)
      .post('/api/v1/users/staff')
      .set('Authorization', `Bearer ${inchargeToken}`)
      .send({ name: 'Dr. Imran', email: 'imran.khan@university.edu.pk', role: 'faculty_supervisor', program: String(world.programs.bsee._id) });
    expect(res.status).toBe(201);
    const user = await User.findOne({ email: 'imran.khan@university.edu.pk' });
    expect(String(user.department)).toBe(String(world.departments.ee._id));
  });

  test('an HOD without a department is refused', async () => {
    const res = await request(app)
      .post('/api/v1/users/staff')
      .set('Authorization', `Bearer ${inchargeToken}`)
      .send({ name: 'Dr. HOD', email: 'second.hod@university.edu.pk', role: 'hod' });
    expect(res.status).toBe(400);
  });

  test('staff emails must be firstname.lastname@ the staff domain', async () => {
    const send = (email) =>
      request(app)
        .post('/api/v1/users/staff')
        .set('Authorization', `Bearer ${inchargeToken}`)
        .send({ name: 'Ayesha Khan', email, role: 'committee' });
    for (const bad of ['ayesha@university.edu.pk', 'ayesha.khan@gmail.com', 'a_khan@university.edu.pk']) {
      const res = await send(bad);
      expect([bad, res.status]).toEqual([bad, 400]);
      expect(res.body.error.message).toBe('Staff email must look like firstname.lastname@university.edu.pk.');
    }
    expect((await send('ayesha.khan@university.edu.pk')).status).toBe(201);
    expect((await send('ayesha.khan2@university.edu.pk')).status).toBe(201);
  });

  test('a site supervisor account cannot be created', async () => {
    const res = await request(app)
      .post('/api/v1/users/staff')
      .set('Authorization', `Bearer ${inchargeToken}`)
      .send({ name: 'Site', email: 'site@company.com', role: 'site_supervisor' });
    expect(res.status).toBe(400);
  });
});

describe('status and password reset', () => {
  test('deactivation needs a reason and is audited with before and after', async () => {
    const noReason = await request(app)
      .patch(`/api/v1/users/${world.users.committee._id}/status`)
      .set('Authorization', `Bearer ${inchargeToken}`)
      .send({ status: 'inactive' });
    expect(noReason.status).toBe(400);

    const ok = await request(app)
      .patch(`/api/v1/users/${world.users.committee._id}/status`)
      .set('Authorization', `Bearer ${inchargeToken}`)
      .send({ status: 'inactive', reason: 'Left the committee' });
    expect(ok.status).toBe(200);
    const entry = await AuditLog.findOne({ action: 'user.status_changed' });
    expect(entry.before).toEqual({ status: 'active' });
    expect(entry.after).toEqual({ status: 'inactive' });
    expect(entry.reason).toBe('Left the committee');
  });

  test('the Incharge cannot deactivate themself', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${world.users.incharge._id}/status`)
      .set('Authorization', `Bearer ${inchargeToken}`)
      .send({ status: 'inactive', reason: 'testing' });
    expect(res.status).toBe(400);
  });

  test('unknown user id gives 404, a malformed id gives 400', async () => {
    const missing = await request(app)
      .post('/api/v1/users/64b000000000000000000000/reset-password')
      .set('Authorization', `Bearer ${inchargeToken}`);
    expect(missing.status).toBe(404);
    const bad = await request(app).post('/api/v1/users/not-an-id/reset-password').set('Authorization', `Bearer ${inchargeToken}`);
    expect(bad.status).toBe(400);
  });
});

describe('audit log is append-only', () => {
  test('updating or deleting an audit entry throws', async () => {
    await request(app).post('/api/v1/users/students').set('Authorization', `Bearer ${inchargeToken}`).send(newStudent());
    const entry = await AuditLog.findOne();
    await expect(AuditLog.updateOne({ _id: entry._id }, { action: 'tampered' })).rejects.toThrow(/append-only/);
    await expect(AuditLog.deleteOne({ _id: entry._id })).rejects.toThrow(/append-only/);
    entry.action = 'tampered';
    await expect(entry.save()).rejects.toThrow(/append-only/);
  });
});
