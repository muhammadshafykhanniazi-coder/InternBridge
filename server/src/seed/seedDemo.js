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
const DOMAIN = env.studentEmailDomains[0] || 'isbstudent.comsats.edu.pk';
const STAFF_DOMAIN = env.staffEmailDomain;
// Students: fa24-bcs-001@isbstudent.comsats.edu.pk. Staff: incharge@comsats.edu.pk.
const mail = (local) => `${local}@${DOMAIN}`;
const staffMail = (local) => `${local}@${STAFF_DOMAIN}`;
// Staff emails are firstname.lastname@comsats.edu.pk, taken from the display name:
// "Dr Kamran Javed (Internship Incharge)" -> kamran.javed@comsats.edu.pk
function staffEmail(name) {
  const words = name
    .replace(/\(.*?\)/g, '')
    .replace(/^(dr|mr|ms|mrs|prof|engr)\.?\s+/i, '')
    .trim()
    .toLowerCase()
    .split(/\s+/);
  return staffMail(`${words[0]}.${words[words.length - 1]}`);
}

// The newer programs. Names of people are made up.
const EXTRA_PROGRAMS = [
  { code: 'BAI', pi: 'Dr Saima Rehman (Program Incharge BAI)', faculty: 'Mr Adeel Shah (Faculty BAI)', students: ['Ahmed Nawaz', 'Fatima Zahid'] },
  { code: 'BDS', pi: 'Dr Omer Farooq (Program Incharge BDS)', faculty: 'Ms Sana Javed (Faculty BDS)', students: ['Hassan Ali', 'Mehwish Akram'] },
  { code: 'BCT', pi: 'Dr Bilal Haider (Program Incharge BCT)', faculty: 'Mr Waqas Ahmed (Faculty BCT)', students: ['Noman Tariq', 'Iqra Saleem'] },
];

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
    incharge: await ensureUser({ name: 'Dr Kamran Javed (Internship Incharge)', email: staffEmail('Dr Kamran Javed (Internship Incharge)'), roleCode: ROLES.INTERNSHIP_INCHARGE }),
    committee: await ensureUser({ name: 'Ayesha Khan (Committee)', email: staffEmail('Ayesha Khan (Committee)'), roleCode: ROLES.COMMITTEE }),
    programIncharge: await ensureUser({ name: 'Dr Imran Ali (Program Incharge BSCS)', email: staffEmail('Dr Imran Ali (Program Incharge BSCS)'), roleCode: ROLES.PROGRAM_INCHARGE, program: bscs }),
    hod: await ensureUser({ name: 'Dr Sana Malik (HOD CS)', email: staffEmail('Dr Sana Malik (HOD CS)'), roleCode: ROLES.HOD, department: cs }),
    faculty1: await ensureUser({ name: 'Mr Usman Tariq (Faculty)', email: staffEmail('Mr Usman Tariq (Faculty)'), roleCode: ROLES.FACULTY_SUPERVISOR, program: bscs }),
    faculty2: await ensureUser({ name: 'Ms Hira Shah (Faculty)', email: staffEmail('Ms Hira Shah (Faculty)'), roleCode: ROLES.FACULTY_SUPERVISOR, program: bscs }),
    // BSSE also gets a Program Incharge and a supervisor, so BSSE students can be assigned and reviewed too.
    programInchargeSe: await ensureUser({ name: 'Dr Nadia Aslam (Program Incharge BSSE)', email: staffEmail('Dr Nadia Aslam (Program Incharge BSSE)'), roleCode: ROLES.PROGRAM_INCHARGE, program: bsse }),
    faculty3: await ensureUser({ name: 'Mr Faisal Iqbal (Faculty BSSE)', email: staffEmail('Mr Faisal Iqbal (Faculty BSSE)'), roleCode: ROLES.FACULTY_SUPERVISOR, program: bsse }),
  };
  for (const key of ['faculty1', 'faculty2', 'faculty3']) {
    const u = staff[key].user;
    const program = key === 'faculty3' ? bsse : bscs;
    await FacultyProfile.updateOne({ user: u._id }, { $setOnInsert: { user: u._id, program: program._id, department: program.department, designation: 'Lecturer' } }, { upsert: true });
  }

  const studentRows = [
    { name: 'Ali Raza', local: 'fa24-bcs-001', regNo: 'FA24-BCS-001', program: bscs, section: 'A' },
    { name: 'Hina Tariq', local: 'fa24-bcs-002', regNo: 'FA24-BCS-002', program: bscs, section: 'A' },
    { name: 'Bilal Ahmed', local: 'fa24-bcs-003', regNo: 'FA24-BCS-003', program: bscs, section: 'B' },
    { name: 'Zara Noor', local: 'fa24-bse-001', regNo: 'FA24-BSE-001', program: bsse, section: 'A' },
    { name: 'Usama Khalid', local: 'fa24-bcs-004', regNo: 'FA24-BCS-004', program: bscs, section: 'B' },
    { name: 'Maryam Iqbal', local: 'fa24-bcs-005', regNo: 'FA24-BCS-005', program: bscs, section: 'B' },
    { name: 'Hamza Rauf', local: 'fa24-bse-002', regNo: 'FA24-BSE-002', program: bsse, section: 'A' },
    { name: 'Ayesha Siddiqui', local: 'fa24-bse-003', regNo: 'FA24-BSE-003', program: bsse, section: 'A' },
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

  // BAI, BDS and BCT: each gets a Program Incharge, a Faculty Supervisor and two students.
  const extra = [];
  for (const x of EXTRA_PROGRAMS) {
    const program = await Program.findOne({ code: x.code });
    const pi = await ensureUser({ name: x.pi, email: staffEmail(x.pi), roleCode: ROLES.PROGRAM_INCHARGE, program });
    const faculty = await ensureUser({ name: x.faculty, email: staffEmail(x.faculty), roleCode: ROLES.FACULTY_SUPERVISOR, program });
    await FacultyProfile.updateOne({ user: faculty.user._id }, { $setOnInsert: { user: faculty.user._id, program: program._id, department: program.department, designation: 'Lecturer' } }, { upsert: true });
    const profiles = [];
    for (const [i, name] of x.students.entries()) {
      const regNo = `FA24-${x.code}-00${i + 1}`;
      const { user } = await ensureUser({ name, email: mail(regNo.toLowerCase()), roleCode: ROLES.STUDENT, program });
      profiles.push(
        await StudentProfile.findOneAndUpdate(
          { user: user._id },
          { $setOnInsert: { user: user._id, regNo, program: program._id, department: program.department, semester: 7, section: 'A' } },
          { upsert: true, returnDocument: 'after' }
        )
      );
    }
    students.push(...profiles);
    extra.push({ x, program, pi: pi.user, faculty: faculty.user, students: profiles });
  }

  // The committee covers every demo program.
  const allPrograms = await Program.find({ code: { $in: ['BSCS', 'BSSE', ...EXTRA_PROGRAMS.map((x) => x.code)] } }).distinct('_id');
  await Committee.updateOne(
    { name: 'CS Internship Committee' },
    { $setOnInsert: { name: 'CS Internship Committee' }, $addToSet: { members: staff.committee.user._id, programs: { $each: allPrograms } } },
    { upsert: true }
  );

  // Supervisors, documents, reviews and marks for most students (see demoActivity.js).
  // FA24-BCS-003 and FA24-BSE-001 stay without a supervisor on purpose.
  await seedDemoActivity(students, {
    faculty1: staff.faculty1.user,
    faculty2: staff.faculty2.user,
    faculty3: staff.faculty3.user,
    incharge: staff.incharge.user,
    committee: staff.committee.user,
    programIncharge: staff.programIncharge.user,
    programInchargeSe: staff.programInchargeSe.user,
    extra,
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
    ['Internship Incharge', staffEmail('Dr Kamran Javed (Internship Incharge)')],
    ['Internship Committee', staffEmail('Ayesha Khan (Committee)')],
    ['Program Incharge (BSCS)', staffEmail('Dr Imran Ali (Program Incharge BSCS)')],
    ['HOD (CS)', staffEmail('Dr Sana Malik (HOD CS)')],
    ['Faculty Supervisor 1', staffEmail('Mr Usman Tariq (Faculty)')],
    ['Faculty Supervisor 2', staffEmail('Ms Hira Shah (Faculty)')],
    ['Program Incharge (BSSE)', staffEmail('Dr Nadia Aslam (Program Incharge BSSE)')],
    ['Faculty Supervisor 3 (BSSE)', staffEmail('Mr Faisal Iqbal (Faculty BSSE)')],
    ...EXTRA_PROGRAMS.flatMap((x) => [
      [`Program Incharge (${x.code})`, staffEmail(x.pi)],
      [`Faculty Supervisor (${x.code})`, staffEmail(x.faculty)],
    ]),
    ...studentRows.map((s) => [`Student ${s.regNo}`, mail(s.local)]),
    ...EXTRA_PROGRAMS.flatMap((x) => x.students.map((_, i) => [`Student FA24-${x.code}-00${i + 1}`, mail(`fa24-${x.code.toLowerCase()}-00${i + 1}`)])),
  ];
}

async function main() {
  if (env.nodeEnv === 'production') throw new Error('seed:demo is for development only.');
  await connectDB(env.mongoUri);
  const rows = await seedDemoData();
  console.log(`Seeded ${require('mongoose').connection.host} / database "${require('mongoose').connection.name}"`);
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

module.exports = { seedDemoData, DEMO_PASSWORD, staffEmail };
