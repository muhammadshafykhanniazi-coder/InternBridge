// Read side of the audit log (the write side is auditService.logAudit).
// The Internship Incharge sees everything. A HOD sees entries made by people in their
// department and entries about students in their department.
const { AuditLog, StudentProfile, User } = require('../models');

async function auditFilterFor(scope) {
  if (scope.type === 'all' && !scope.ctx.departments.length) return {};
  const students = await StudentProfile.find(scope.studentFilter).select('_id user');
  const departmentFilter = scope.ctx.department ? { department: scope.ctx.department } : scope.ctx.departments.length ? { department: { $in: scope.ctx.departments } } : null;
  const people = departmentFilter ? await User.find(departmentFilter).distinct('_id') : [];
  const actorIds = [...people, ...students.map((s) => s.user)];
  return { $or: [{ actor: { $in: actorIds } }, { entityId: { $in: students.map((s) => s._id) } }] };
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function listAudit(scope, q) {
  const parts = [await auditFilterFor(scope)];
  if (q.action) parts.push({ action: new RegExp(`^${escape(q.action)}`) }); // "submission" matches submission.*
  if (q.entityType) parts.push({ entityType: q.entityType });
  if (q.actor) {
    const rx = new RegExp(escape(q.actor), 'i');
    const ids = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id');
    parts.push({ $or: [{ actor: { $in: ids } }, { actorLabel: rx }] });
  }
  if (q.from || q.to) parts.push({ at: { ...(q.from && { $gte: q.from }), ...(q.to && { $lte: q.to }) } });
  const filter = { $and: parts };
  const [items, total] = await Promise.all([
    AuditLog.find(filter).sort({ at: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate('actor', 'name email roleCode'),
    AuditLog.countDocuments(filter),
  ]);
  return { items, total, page: q.page, limit: q.limit };
}

// The distinct action names, for the filter dropdown.
async function actionNames(scope) {
  return (await AuditLog.distinct('action', await auditFilterFor(scope))).sort();
}

module.exports = { listAudit, actionNames, auditFilterFor };
