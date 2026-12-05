// A slightly bigger test university, shared by the Step 2 and Step 3 API tests.
const { buildWorld, makeUser } = require('./factory');
const { StudentProfile, FacultyProfile, SupervisorAssignment, Committee } = require('../../src/models');
const { ROLES } = require('../../src/constants/roles');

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

module.exports = { buildScopeWorld };
