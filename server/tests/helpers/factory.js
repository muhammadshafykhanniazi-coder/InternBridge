// Builds a small university for tests: roles, two departments, programs and one user per role.
const request = require('supertest');
const { User, Role, Department, Program, StudentProfile, FacultyProfile } = require('../../src/models');
const { ROLES } = require('../../src/constants/roles');
const { hashPassword } = require('../../src/utils/password');
const { seedPermissionsAndRoles } = require('../../src/seed/seedCore');

const PASSWORD = 'Test@12345';

async function makeUser({ roleCode, email, program, department, mustChangePassword = false, status = 'active' }) {
  const role = await Role.findOne({ code: roleCode });
  return User.create({
    name: `${roleCode} user`,
    email,
    passwordHash: await hashPassword(PASSWORD),
    role: role._id,
    roleCode,
    program: program?._id,
    department: department?._id ?? program?.department,
    mustChangePassword,
    status,
  });
}

async function buildWorld() {
  await seedPermissionsAndRoles();
  const cs = await Department.create({ name: 'Computer Science', code: 'CS' });
  const ee = await Department.create({ name: 'Electrical Engineering', code: 'EE' });
  const bscs = await Program.create({ name: 'BS Computer Science', code: 'BSCS', department: cs._id });
  const bsee = await Program.create({ name: 'BS Electrical Engineering', code: 'BSEE', department: ee._id });

  const users = {
    incharge: await makeUser({ roleCode: ROLES.INTERNSHIP_INCHARGE, email: 'incharge@university.edu.pk' }),
    committee: await makeUser({ roleCode: ROLES.COMMITTEE, email: 'committee@university.edu.pk' }),
    programIncharge: await makeUser({ roleCode: ROLES.PROGRAM_INCHARGE, email: 'pi@university.edu.pk', program: bscs }),
    hod: await makeUser({ roleCode: ROLES.HOD, email: 'hod@university.edu.pk', department: cs }),
    faculty: await makeUser({ roleCode: ROLES.FACULTY_SUPERVISOR, email: 'faculty@university.edu.pk', program: bscs }),
    student: await makeUser({ roleCode: ROLES.STUDENT, email: 'student@university.edu.pk', program: bscs }),
  };
  await StudentProfile.create({ user: users.student._id, regNo: 'FA22-BCS-001', program: bscs._id, department: cs._id, semester: 5 });
  await FacultyProfile.create({ user: users.faculty._id, program: bscs._id, department: cs._id });

  return { departments: { cs, ee }, programs: { bscs, bsee }, users };
}

async function loginAs(app, email, password = PASSWORD) {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`Login failed for ${email}: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.token;
}

module.exports = { buildWorld, loginAs, makeUser, PASSWORD };
