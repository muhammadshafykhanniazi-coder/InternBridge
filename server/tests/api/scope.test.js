const request = require('supertest');
const { createApp } = require('../../src/app');
const { startDB, clearDB, stopDB } = require('../helpers/db');
const { buildWorld, loginAs, makeUser } = require('../helpers/factory');
const { StudentProfile, FacultyProfile, SupervisorAssignment, Committee, User, AuditLog } = require('../../src/models');
const { ROLES } = require('../../src/constants/roles');

const app = createApp();
let w; // the test university
const tokens = {};

// buildWorld gives: CS dept (BSCS) and EE dept (BSEE), one user per role, and
// student "FA22-BCS-001" in BSCS. Here we add:
//   - csStudent2: BSCS, not assigned to anyone
//   - eeStudent:  BSEE (other department)
//   - eeFaculty:  faculty in BSEE
//   - an active assignment faculty -> student (the first BSCS student)
//   - a committee covering BSCS only, with the committee user as member
async function buildScopeWorld() {
  const base = await buildWorld();
  const { programs, departments, users } = base;
  const csStudent1 = await StudentProfile.findOne({ user: users.student._id });

  const csUser2 = await makeUser({ roleCode: ROLES.STUDENT, email: 'cs2@university.edu.pk', program: programs.bscs });
  const csStudent2 = await StudentProfile.create({ user: csUser2._id, regNo: 'FA22-BCS-002', program: programs.bscs._id, department: departments.cs._id, semester: 5, section: 'B' });

  const eeUser = await makeUser({ roleCode: ROLES.STUDENT, email: 'ee1@university.edu.pk', program: programs.bsee });
  const eeStudent = await StudentProfile.create({ user: eeUser._id, regNo: 'FA22-BEE-001', program: programs.bsee._id, department: departments.ee._id, semester: 5 });

  const eeFacultyUser = await makeUser({ roleCode: ROLES.FACULTY_SUPERVISOR, email: 'eefaculty@university.edu.pk', program: programs.bsee });
  const eeFaculty = await FacultyProfile.create({ user: eeFacultyUser._id, program: programs.bsee._id, department: departments.ee._id });
  const csFaculty = await FacultyProfile.findOne({ user: users.faculty._id });

  await SupervisorAssignment.create({ student: csStudent1._id, faculty: users.faculty._id, assignedBy: users.programIncharge._id });
  await Committee.create({ name: 'CS Committee', programs: [programs.bscs._id], members: [users.committee._id] });

  return { ...base, csStudent1, csStudent2, eeStudent, csFaculty, eeFaculty, eeUser };
}

const get = (path, who) => request(app).get(path).set('Authorization', `Bearer ${tokens[who]}`);
const regNos = (res) => res.body.items.map((s) => s.regNo).sort();

beforeAll(startDB, 120000);
afterAll(stopDB);
beforeEach(async () => {
  await clearDB();
  w = await buildScopeWorld();
  for (const [key, email] of Object.entries({
    student: 'student@university.edu.pk',
    committee: 'committee@university.edu.pk',
    incharge: 'incharge@university.edu.pk',
    pi: 'pi@university.edu.pk',
    hod: 'hod@university.edu.pk',
    faculty: 'faculty@university.edu.pk',
  })) {
    tokens[key] = await loginAs(app, email);
  }
});

describe('Student (acceptance test 1)', () => {
  test('the list contains only themself', async () => {
    const res = await get('/api/v1/students', 'student');
    expect(res.status).toBe(200);
    expect(regNos(res)).toEqual(['FA22-BCS-001']);
  });

  test("another student's record answers 404, their own answers 200", async () => {
    expect((await get(`/api/v1/students/${w.csStudent2._id}`, 'student')).status).toBe(404);
    expect((await get(`/api/v1/students/${w.csStudent1._id}`, 'student')).status).toBe(200);
  });

  test('can edit personal fields but not registration number or program', async () => {
    const ok = await request(app).patch('/api/v1/me/profile').set('Authorization', `Bearer ${tokens.student}`).send({ phone: '+92 300 1234567' });
    expect(ok.status).toBe(200);
    const sneaky = await request(app).patch('/api/v1/me/profile').set('Authorization', `Bearer ${tokens.student}`).send({ regNo: 'HACKED' });
    expect(sneaky.status).toBe(400);
    const staffRoute = await request(app)
      .patch(`/api/v1/students/${w.csStudent1._id}/academic`)
      .set('Authorization', `Bearer ${tokens.student}`)
      .send({ semester: 8, reason: 'want to graduate' });
    expect(staffRoute.status).toBe(403);
  });

  test('cannot see faculty lists', async () => {
    expect((await get('/api/v1/faculty', 'student')).status).toBe(403);
  });
});

describe('Internship Committee (acceptance test 3)', () => {
  test('sees only students of its committee programs', async () => {
    expect(regNos(await get('/api/v1/students', 'committee'))).toEqual(['FA22-BCS-001', 'FA22-BCS-002']);
    expect((await get(`/api/v1/students/${w.eeStudent._id}`, 'committee')).status).toBe(404);
  });

  test('a committee member in no active committee sees nobody', async () => {
    await Committee.updateMany({}, { isActive: false });
    const res = await get('/api/v1/students', 'committee');
    expect(res.body.items).toEqual([]);
  });
});

describe('Program Incharge (acceptance test 7)', () => {
  test('sees only their program students', async () => {
    expect(regNos(await get('/api/v1/students', 'pi'))).toEqual(['FA22-BCS-001', 'FA22-BCS-002']);
  });

  test('asking for another program returns nothing instead of widening the scope', async () => {
    const res = await get(`/api/v1/students?program=${w.programs.bsee._id}`, 'pi');
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
  });

  test("another program's student and faculty answer 404", async () => {
    expect((await get(`/api/v1/students/${w.eeStudent._id}`, 'pi')).status).toBe(404);
    expect((await get(`/api/v1/faculty/${w.eeFaculty._id}`, 'pi')).status).toBe(404);
  });

  test('faculty list shows only their program, with the assigned student count', async () => {
    const res = await get('/api/v1/faculty', 'pi');
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].assignedCount).toBe(1);
  });

  test('filters by semester and section work inside the scope', async () => {
    expect(regNos(await get('/api/v1/students?section=B', 'pi'))).toEqual(['FA22-BCS-002']);
    expect(regNos(await get('/api/v1/students?search=BCS-001', 'pi'))).toEqual(['FA22-BCS-001']);
  });
});

describe('HOD (acceptance tests 11 and 12)', () => {
  test('sees their department only', async () => {
    expect(regNos(await get('/api/v1/students', 'hod'))).toEqual(['FA22-BCS-001', 'FA22-BCS-002']);
    expect((await get(`/api/v1/students/${w.eeStudent._id}`, 'hod')).status).toBe(404);
    expect((await get(`/api/v1/faculty/${w.eeFaculty._id}`, 'hod')).status).toBe(404);
    expect((await get(`/api/v1/faculty/${w.csFaculty._id}`, 'hod')).status).toBe(200);
  });

  test('cannot change student records', async () => {
    const res = await request(app)
      .patch(`/api/v1/students/${w.csStudent1._id}/academic`)
      .set('Authorization', `Bearer ${tokens.hod}`)
      .send({ semester: 6, reason: 'testing' });
    expect(res.status).toBe(403);
  });
});

describe('Faculty Supervisor (acceptance test 9)', () => {
  test('sees only assigned students', async () => {
    expect(regNos(await get('/api/v1/students', 'faculty'))).toEqual(['FA22-BCS-001']);
    expect((await get(`/api/v1/students/${w.csStudent2._id}`, 'faculty')).status).toBe(404);
  });

  test('loses access as soon as the assignment ends', async () => {
    await SupervisorAssignment.updateMany({}, { isActive: false, effectiveTo: new Date() });
    expect((await get(`/api/v1/students/${w.csStudent1._id}`, 'faculty')).status).toBe(404);
  });
});

describe('Internship Incharge', () => {
  test('sees every student when no department list is set', async () => {
    expect(regNos(await get('/api/v1/students', 'incharge'))).toEqual(['FA22-BCS-001', 'FA22-BCS-002', 'FA22-BEE-001']);
  });

  test('with a department list, sees only those departments', async () => {
    await User.updateOne({ _id: w.users.incharge._id }, { departments: [w.departments.ee._id] });
    expect(regNos(await get('/api/v1/students', 'incharge'))).toEqual(['FA22-BEE-001']);
  });

  test('moving a student to another program updates both records and is audited', async () => {
    const res = await request(app)
      .patch(`/api/v1/students/${w.csStudent2._id}/academic`)
      .set('Authorization', `Bearer ${tokens.incharge}`)
      .send({ program: String(w.programs.bsee._id), reason: 'Program transfer approved' });
    expect(res.status).toBe(200);
    const profile = await StudentProfile.findById(w.csStudent2._id);
    const user = await User.findById(profile.user);
    expect(String(profile.department)).toBe(String(w.departments.ee._id));
    expect(String(user.program)).toBe(String(w.programs.bsee._id));
    const entry = await AuditLog.findOne({ action: 'student.academic_updated' });
    expect(entry.before.program).toBe(String(w.programs.bscs._id));
    expect(entry.reason).toBe('Program transfer approved');
  });
});

describe('ids', () => {
  test('a malformed id is 400 and an unknown id is 404', async () => {
    expect((await get('/api/v1/students/not-an-id', 'incharge')).status).toBe(400);
    expect((await get('/api/v1/students/64b000000000000000000000', 'incharge')).status).toBe(404);
  });
});

describe('Committees (managed by the Incharge)', () => {
  test('Incharge creates a committee; members must have the committee role', async () => {
    const ok = await request(app)
      .post('/api/v1/committees')
      .set('Authorization', `Bearer ${tokens.incharge}`)
      .send({ name: 'EE Committee', programs: [String(w.programs.bsee._id)], members: [String(w.users.committee._id)] });
    expect(ok.status).toBe(201);
    // The committee member now sees BSCS (first committee) and BSEE (new one).
    expect(regNos(await get('/api/v1/students', 'committee'))).toEqual(['FA22-BCS-001', 'FA22-BCS-002', 'FA22-BEE-001']);

    const bad = await request(app)
      .post('/api/v1/committees')
      .set('Authorization', `Bearer ${tokens.incharge}`)
      .send({ name: 'Bad', programs: [String(w.programs.bsee._id)], members: [String(w.users.student._id)] });
    expect(bad.status).toBe(400);
  });

  test('other roles cannot manage committees', async () => {
    const res = await request(app)
      .post('/api/v1/committees')
      .set('Authorization', `Bearer ${tokens.hod}`)
      .send({ name: 'Mine', programs: [String(w.programs.bscs._id)] });
    expect(res.status).toBe(403);
  });
});
