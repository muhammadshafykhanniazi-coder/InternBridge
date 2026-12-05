// Demo data so you can try every role in the browser.
// Run with: npm run seed:demo   (after npm run seed)
// Safe to run again: existing accounts are left as they are.
// NEVER run this on a real university database: every demo account shares one known password.
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const { Role, User, Department, Program, StudentProfile, FacultyProfile, Committee, SupervisorAssignment, Opportunity } = require('../models');
const { ROLES } = require('../constants/roles');
const { hashPassword } = require('../utils/password');
const { seedPermissionsAndRoles, seedDemoAcademics } = require('./seedCore');
const { seedDemoActivity } = require('./demoActivity');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Demo@12345';
const DOMAIN = env.studentEmailDomains[0] || 'university.edu.pk';
const mail = (local) => `${local}@${DOMAIN}`;

async function ensureUser({ name, email, roleCode, program, department }) {
  const existing = await User.findOne({ email });
  if (existing) {
    // Running seed:demo again resets a demo account, so you can always log in with the demo password,
    // even if the account was made earlier by "npm run seed" or its password was changed.
    const role = await Role.findOne({ code: roleCode });
    existing.passwordHash = await hashPassword(DEMO_PASSWORD);
    existing.mustChangePassword = false;
    existing.status = 'active';
    existing.role = role._id;
    existing.roleCode = roleCode;
    await existing.save();
    return { user: existing, created: false };
  }
  const role = await Role.findOne({ code: roleCode });
  const user = await User.create({
    name,
    email,
    passwordHash: await hashPassword(DEMO_PASSWORD),
    role: role._id,
    roleCode,
    program: program?._id,
    department: department?._id ?? program?.department,
    mustChangePassword: false, // demo accounts skip the forced change so you can switch quickly
  });
  return { user, created: true };
}

// Creates the demo data on an already-connected database. Returns the list of logins.
async function seedDemoData() {
  await seedPermissionsAndRoles();
  await seedDemoAcademics();

  const cs = await Department.findOne({ code: 'CS' });
  const bscs = await Program.findOne({ code: 'BSCS' });
  const bsse = await Program.findOne({ code: 'BSSE' });

  const staff = {
    // A demo Internship Incharge (the admin role), so the Users, Deadlines and Marking policy screens can be tried.
    incharge: await ensureUser({ name: 'Dr Kamran Javed (Internship Incharge)', email: mail('incharge'), roleCode: ROLES.INTERNSHIP_INCHARGE }),
    committee: await ensureUser({ name: 'Ayesha Khan (Committee)', email: mail('committee'), roleCode: ROLES.COMMITTEE }),
    programIncharge: await ensureUser({ name: 'Dr Imran Ali (Program Incharge BSCS)', email: mail('pi.bscs'), roleCode: ROLES.PROGRAM_INCHARGE, program: bscs }),
    hod: await ensureUser({ name: 'Dr Sana Malik (HOD CS)', email: mail('hod.cs'), roleCode: ROLES.HOD, department: cs }),
    faculty1: await ensureUser({ name: 'Mr Usman Tariq (Faculty)', email: mail('faculty1'), roleCode: ROLES.FACULTY_SUPERVISOR, program: bscs }),
    faculty2: await ensureUser({ name: 'Ms Hira Shah (Faculty)', email: mail('faculty2'), roleCode: ROLES.FACULTY_SUPERVISOR, program: bscs }),
    // BSSE also gets a Program Incharge and a supervisor, so BSSE students can be assigned and reviewed too.
    programInchargeSe: await ensureUser({ name: 'Dr Nadia Aslam (Program Incharge BSSE)', email: mail('pi.bsse'), roleCode: ROLES.PROGRAM_INCHARGE, program: bsse }),
    faculty3: await ensureUser({ name: 'Mr Faisal Iqbal (Faculty BSSE)', email: mail('faculty3'), roleCode: ROLES.FACULTY_SUPERVISOR, program: bsse }),
  };
  for (const key of ['faculty1', 'faculty2', 'faculty3']) {
    const u = staff[key].user;
    const program = key === 'faculty3' ? bsse : bscs;
    await FacultyProfile.updateOne({ user: u._id }, { $setOnInsert: { user: u._id, program: program._id, department: program.department, designation: 'Lecturer' } }, { upsert: true });
  }

  const studentRows = [
    { name: 'Ali Raza', local: 'fa22-bcs-001', regNo: 'FA22-BCS-001', program: bscs, section: 'A' },
    { name: 'Hina Tariq', local: 'fa22-bcs-002', regNo: 'FA22-BCS-002', program: bscs, section: 'A' },
    { name: 'Bilal Ahmed', local: 'fa22-bcs-003', regNo: 'FA22-BCS-003', program: bscs, section: 'B' },
    { name: 'Zara Noor', local: 'fa22-bse-001', regNo: 'FA22-BSE-001', program: bsse, section: 'A' },
    { name: 'Usama Khalid', local: 'fa22-bcs-004', regNo: 'FA22-BCS-004', program: bscs, section: 'B' },
    { name: 'Maryam Iqbal', local: 'fa22-bcs-005', regNo: 'FA22-BCS-005', program: bscs, section: 'B' },
    { name: 'Hamza Rauf', local: 'fa22-bse-002', regNo: 'FA22-BSE-002', program: bsse, section: 'A' },
    { name: 'Ayesha Siddiqui', local: 'fa22-bse-003', regNo: 'FA22-BSE-003', program: bsse, section: 'A' },
  ];
  const students = [];
  for (const s of studentRows) {
    const { user } = await ensureUser({ name: s.name, email: mail(s.local), roleCode: ROLES.STUDENT, program: s.program });
    const profile = await StudentProfile.findOneAndUpdate(
      { user: user._id },
      { $setOnInsert: { user: user._id, regNo: s.regNo, program: s.program._id, department: s.program.department, semester: 7, section: s.section } },
      { upsert: true, returnDocument: 'after' }
    );
    students.push(profile);
  }

  // The committee covers both programs.
  await Committee.updateOne(
    { name: 'CS Internship Committee' },
    { $setOnInsert: { name: 'CS Internship Committee', programs: [bscs._id, bsse._id] }, $addToSet: { members: staff.committee.user._id } },
    { upsert: true }
  );

  // Supervisors, documents, reviews and marks for most students (see demoActivity.js).
  // FA22-BCS-003 and FA22-BSE-001 stay without a supervisor on purpose.
  await seedDemoActivity(students, {
    faculty1: staff.faculty1.user,
    faculty2: staff.faculty2.user,
    faculty3: staff.faculty3.user,
    incharge: staff.incharge.user,
    committee: staff.committee.user,
    programIncharge: staff.programIncharge.user,
    programInchargeSe: staff.programInchargeSe.user,
  });

  // Two sample posts on the opportunities board (example.com links, no real companies).
  const samples = [
    { title: 'Web Development Intern', company: 'Example Tech (demo)', link: 'https://example.com/jobs/web-intern', description: 'Six-week summer internship. React and Node.js.' },
    { title: 'Data Analyst Intern', company: 'Sample Analytics (demo)', link: 'https://example.com/jobs/data-intern', programs: [bscs._id] },
  ];
  for (const s of samples) {
    await Opportunity.updateOne({ title: s.title, company: s.company }, { $setOnInsert: s }, { upsert: true });
  }

  return [
    ['Internship Incharge', mail('incharge')],
    ['Internship Committee', mail('committee')],
    ['Program Incharge (BSCS)', mail('pi.bscs')],
    ['HOD (CS)', mail('hod.cs')],
    ['Faculty Supervisor 1', mail('faculty1')],
    ['Faculty Supervisor 2', mail('faculty2')],
    ['Program Incharge (BSSE)', mail('pi.bsse')],
    ['Faculty Supervisor 3 (BSSE)', mail('faculty3')],
    ...studentRows.map((s) => [`Student ${s.regNo}`, mail(s.local)]),
  ];
}

async function main() {
  if (env.nodeEnv === 'production') throw new Error('seed:demo is for development only.');
  await connectDB(env.mongoUri);
  const rows = await seedDemoData();
  console.log(`\nDemo accounts (password for all: ${DEMO_PASSWORD})`);
  console.log('--------------------------------------------------');
  rows.forEach(([who, email]) => console.log(`${who.padEnd(26)} ${email}`));
  await disconnectDB();
}

if (require.main === module) {
  main().catch(async (err) => {
    console.error('Demo seed failed:', err.message);
    await disconnectDB();
    process.exit(1);
  });
}

module.exports = { seedDemoData, DEMO_PASSWORD };
