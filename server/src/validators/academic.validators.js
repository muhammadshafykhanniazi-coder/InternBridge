const { z, objectId } = require('./common');

const departmentSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(12),
}).strict();

const programSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(12),
  department: objectId,
}).strict();

const programQuery = z.object({ department: objectId.optional() });

module.exports = { departmentSchema, programSchema, programQuery };
