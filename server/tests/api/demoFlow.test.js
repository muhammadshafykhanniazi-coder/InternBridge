// The full click-through from the Step 8b guide, done through the API on the demo data:
// Incharge creates a student -> student changes password and submits the intake (refused: no supervisor)
// -> Program Incharge assigns faculty1 -> student submits -> faculty1 approves -> Incharge approves -> interning.
const request = require('supertest');
const { createApp } = require('../../src/app');
const env = require('../../src/config/env');
const { startDB, clearDB, stopDB } = require('../helpers/db');
const { seedDemoData, DEMO_PASSWORD } = require('../../src/seed/seedDemo');
const { Program } = require('../../src/models');

const app = createApp();
const DOMAIN = env.studentEmailDomains[0];
const STAFF = env.staffEmailDomain;
const login = async (email, password = DEMO_PASSWORD) => {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  expect([email, res.status]).toEqual([email, 200]);
  return res.body.token;
};
const as = (token) => ({
  get: (p) => request(app).get(p).set('Authorization', `Bearer ${token}`),
  post: (p, body) => request(app).post(p).set('Authorization', `Bearer ${token}`).send(body),
});

const INTAKE = {
  companyName: 'Example Tech',
  companyAddress: '12 Main Boulevard, Islamabad',
  jobTitle: 'Backend Intern',
  mode: 'onsite',
  startDate: '2027-01-10',
  endDate: '2027-03-10',
  siteSupervisorName: 'Sara Ahmed',
  siteSupervisorEmail: 'sara@example.com',
};

beforeAll(startDB, 120000);
afterAll(stopDB);
beforeEach(async () => {
  await clearDB();
  await seedDemoData();
});

test.each([
  ['BSCS', 'pi.bscs', 'faculty1'],
  ['BSSE', 'pi.bsse', 'faculty3'],
])('a new %s student goes all the way from account creation to interning', async (code, piLocal, facultyLocal) => {
  const incharge = as(await login(`incharge@${STAFF}`));
  const program = await Program.findOne({ code });

  // 1. The Incharge creates the account.
  const email = `fa24-${code.toLowerCase()}-099@${DOMAIN}`;
  const created = await incharge.post('/api/v1/users/students', { name: 'New Student', email, regNo: `FA24-${code}-099`, program: String(program._id), semester: 7 });
  expect(created.status).toBe(201);

  // 2. The student logs in with the temporary password and must change it first.
  const first = await request(app).post('/api/v1/auth/login').send({ email, password: created.body.tempPassword });
  expect(first.body.mustChangePassword).toBe(true);
  const changed = await as(first.body.token).post('/api/v1/auth/change-password', { currentPassword: created.body.tempPassword, newPassword: 'Student@123' });
  expect(changed.status).toBe(200);
  const student = as(changed.body.token);

  // 3. Saving works, submitting is refused because there is no supervisor yet.
  const draft = await student.post('/api/v1/submissions', { docType: 'intake', form: INTAKE });
  expect(draft.status).toBe(201);
  const id = draft.body.submission._id;
  expect((await student.post(`/api/v1/submissions/${id}/submit`)).body.error.code).toBe('NO_SUPERVISOR');

  // 4. The Program Incharge sees the student in "without a supervisor" and assigns the program's supervisor.
  const pi = as(await login(`${piLocal}@${STAFF}`));
  const unassigned = await pi.get('/api/v1/assignments/unassigned?limit=100');
  const row = unassigned.body.items.find((s) => s.regNo === `FA24-${code}-099`);
  expect(row).toBeDefined();
  const faculty = await pi.get('/api/v1/faculty?limit=100');
  const supervisor = faculty.body.items.find((f) => f.user.email === `${facultyLocal}@${STAFF}`);
  expect(supervisor).toBeDefined();
  expect((await pi.post('/api/v1/assignments', { facultyId: supervisor._id, studentIds: [row._id], type: 'primary' })).status).toBe(201);
  expect((await student.get('/api/v1/me')).body.supervisor.email).toBe(`${facultyLocal}@${STAFF}`);

  // 5. Now the student can submit, and it lands in the supervisor's queue.
  expect((await student.post(`/api/v1/submissions/${id}/submit`)).status).toBe(200);
  const fac = as(await login(`${facultyLocal}@${STAFF}`));
  const queue = await fac.get('/api/v1/submissions?awaiting=me&limit=100');
  expect(queue.body.items.map((s) => s._id)).toContain(id);
  expect((await fac.post(`/api/v1/submissions/${id}/review`, { decision: 'approve' })).status).toBe(200);

  // 6. Then the Incharge's queue, then the student is interning.
  const officeQueue = await incharge.get('/api/v1/submissions?awaiting=me&limit=100');
  expect(officeQueue.body.items.map((s) => s._id)).toContain(id);
  expect((await incharge.post(`/api/v1/submissions/${id}/review`, { decision: 'approve' })).status).toBe(200);
  expect((await student.get('/api/v1/me')).body.profile.internshipStatus).toBe('interning');
});
