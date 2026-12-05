const { FacultyProfile, SupervisorAssignment } = require('../models');
const { withinScope } = require('./scopeService');

// Adds assignedCount (active assignments) to each faculty profile: the workload number.
async function withWorkload(profiles) {
  const userIds = profiles.map((p) => p.user._id || p.user);
  const counts = await SupervisorAssignment.aggregate([
    { $match: { faculty: { $in: userIds }, isActive: true } },
    { $group: { _id: '$faculty', count: { $sum: 1 } } },
  ]);
  const byUser = new Map(counts.map((c) => [String(c._id), c.count]));
  return profiles.map((p) => ({ ...p.toJSON(), assignedCount: byUser.get(String(p.user._id || p.user)) || 0 }));
}

async function listFaculty(scopeFilter, q) {
  const filter = {};
  if (q.program) filter.program = q.program;
  if (q.department) filter.department = q.department;
  const finalFilter = withinScope(scopeFilter, filter);
  const [profiles, total] = await Promise.all([
    FacultyProfile.find(finalFilter)
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .populate([
        { path: 'user', select: 'name email status' },
        { path: 'program', select: 'code name' },
      ]),
    FacultyProfile.countDocuments(finalFilter),
  ]);
  return { items: await withWorkload(profiles), total, page: q.page, limit: q.limit };
}

async function getFacultyDetail(faculty) {
  const profile = await FacultyProfile.findById(faculty._id).populate([
    { path: 'user', select: 'name email status' },
    { path: 'program', select: 'code name' },
    { path: 'department', select: 'code name' },
  ]);
  const [withCount] = await withWorkload([profile]);
  return withCount;
}

module.exports = { listFaculty, getFacultyDetail };
