const { Permission, Role, User, Department, Program } = require('../models');
const { ROLE_PERMISSIONS } = require('../constants/rolePermissions');
const { ALL_PERMISSIONS } = require('../constants/permissions');
const { SCOPE_TYPES, ROLE_NAMES, ROLES } = require('../constants/roles');
const { hashPassword } = require('../utils/password');
const { logAudit, AUDIT_ACTIONS } = require('../services/auditService');

// Safe to run many times: it updates what exists and creates what is missing.
async function seedPermissionsAndRoles() {
  for (const code of ALL_PERMISSIONS) {
    await Permission.updateOne({ code }, { $setOnInsert: { code } }, { upsert: true });
  }
  const permissions = await Permission.find({ code: { $in: ALL_PERMISSIONS } });
  const idByCode = new Map(permissions.map((p) => [p.code, p._id]));

  for (const [code, codes] of Object.entries(ROLE_PERMISSIONS)) {
    await Role.updateOne(
      { code },
      { $set: { name: ROLE_NAMES[code], scopeType: SCOPE_TYPES[code], permissions: codes.map((c) => idByCode.get(c)) } },
      { upsert: true }
    );
  }
  await logAudit({ actorLabel: 'system:seed', action: AUDIT_ACTIONS.ROLE_PERMISSIONS_SEEDED, entityType: 'Role' });
  return { permissions: permissions.length, roles: Object.keys(ROLE_PERMISSIONS).length };
}

// Creates the first Internship Incharge if none exists yet.
async function seedBootstrapIncharge({ name, email, password }) {
  const existing = await User.findOne({ roleCode: ROLES.INTERNSHIP_INCHARGE });
  if (existing) return { created: false, email: existing.email };
  const role = await Role.findOne({ code: ROLES.INTERNSHIP_INCHARGE });
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash: await hashPassword(password),
    role: role._id,
    roleCode: ROLES.INTERNSHIP_INCHARGE,
    mustChangePassword: true,
  });
  await logAudit({ actorLabel: 'system:seed', action: AUDIT_ACTIONS.USER_CREATED, entityType: 'User', entityId: user._id, after: { email: user.email, roleCode: user.roleCode } });
  return { created: true, email: user.email };
}

// One department and five programs so there is something to pick in forms.
async function seedDemoAcademics() {
  const dept = await Department.findOneAndUpdate(
    { code: 'CS' },
    { $setOnInsert: { name: 'Department of Computer Science', code: 'CS' } },
    { upsert: true, returnDocument: 'after' }
  );
  // Program codes match the middle of registration numbers (FA24-BCS-080 is a BCS student).
  // Databases seeded before used BSCS and BSSE: rename those in place so nothing is lost.
  for (const [oldCode, newCode] of [['BS' + 'CS', 'BCS'], ['BS' + 'SE', 'BSE']]) {
    if (!(await Program.exists({ code: newCode }))) await Program.updateOne({ code: oldCode }, { code: newCode });
  }
  for (const p of [
    { code: 'BCS', name: 'BS Computer Science' },
    { code: 'BSE', name: 'BS Software Engineering' },
    { code: 'BAI', name: 'BS Artificial Intelligence' },
    { code: 'BDS', name: 'BS Data Science' },
    { code: 'BCT', name: 'BS Cyber Technology' }, // name is a guess: rename it in the database if your campus uses another
  ]) {
    await Program.updateOne({ code: p.code }, { $setOnInsert: { ...p, department: dept._id } }, { upsert: true });
  }
  return { department: dept.code };
}

module.exports = { seedPermissionsAndRoles, seedBootstrapIncharge, seedDemoAcademics };
