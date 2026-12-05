const ApiError = require('../utils/ApiError');
const { Committee, Program, User } = require('../models');
const { ROLES } = require('../constants/roles');
const { logAudit, AUDIT_ACTIONS } = require('./auditService');

async function checkPrograms(ids = []) {
  const found = await Program.countDocuments({ _id: { $in: ids } });
  if (found !== new Set(ids.map(String)).size) throw ApiError.badRequest('One or more programs do not exist.');
}

async function checkMembers(ids = []) {
  const found = await User.countDocuments({ _id: { $in: ids }, roleCode: ROLES.COMMITTEE });
  if (found !== new Set(ids.map(String)).size) {
    throw ApiError.badRequest('Every member must be an existing user with the Internship Committee role.');
  }
}

const POPULATE = [
  { path: 'programs', select: 'code name' },
  { path: 'members', select: 'name email' },
];

async function listCommittees() {
  return Committee.find().sort({ name: 1 }).populate(POPULATE);
}

async function createCommittee(data, req) {
  await checkPrograms(data.programs);
  await checkMembers(data.members);
  const committee = await Committee.create({ ...data, createdBy: req.user._id });
  await logAudit({ req, action: AUDIT_ACTIONS.COMMITTEE_CREATED, entityType: 'Committee', entityId: committee._id, after: data });
  return Committee.findById(committee._id).populate(POPULATE);
}

async function updateCommittee(id, changes, req) {
  const committee = await Committee.findById(id);
  if (!committee) throw ApiError.notFound('Committee not found.');
  if (changes.programs) await checkPrograms(changes.programs);
  if (changes.members) await checkMembers(changes.members);
  const before = { name: committee.name, programs: committee.programs.map(String), members: committee.members.map(String), isActive: committee.isActive };
  Object.assign(committee, changes);
  await committee.save();
  await logAudit({ req, action: AUDIT_ACTIONS.COMMITTEE_UPDATED, entityType: 'Committee', entityId: committee._id, before, after: changes });
  return Committee.findById(committee._id).populate(POPULATE);
}

module.exports = { listCommittees, createCommittee, updateCommittee };
