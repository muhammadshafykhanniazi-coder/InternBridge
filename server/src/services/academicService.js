const ApiError = require('../utils/ApiError');
const { Department, Program } = require('../models');
const { logAudit, AUDIT_ACTIONS } = require('./auditService');

async function createDepartment(data, req) {
  const dept = await Department.create(data);
  await logAudit({ req, action: AUDIT_ACTIONS.DEPARTMENT_CREATED, entityType: 'Department', entityId: dept._id, after: data });
  return dept;
}

async function createProgram(data, req) {
  const dept = await Department.findById(data.department);
  if (!dept) throw ApiError.badRequest('Unknown department.');
  const program = await Program.create(data);
  await logAudit({ req, action: AUDIT_ACTIONS.PROGRAM_CREATED, entityType: 'Program', entityId: program._id, after: data });
  return program;
}

const listDepartments = () => Department.find().sort({ name: 1 });
const listPrograms = (filter = {}) => Program.find(filter).sort({ name: 1 }).populate('department', 'code name');

module.exports = { createDepartment, createProgram, listDepartments, listPrograms };
