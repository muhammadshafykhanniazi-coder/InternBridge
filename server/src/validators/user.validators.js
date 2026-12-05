const { z, objectId, email } = require('./common');
const { ROLES } = require('../constants/roles');

const name = z.string().trim().min(2, 'Name is too short.').max(120);

const studentSchema = z.object({
  name,
  email,
  regNo: z.string().trim().min(3).max(30),
  program: objectId,
  semester: z.coerce.number().int().min(1).max(12),
  section: z.string().trim().max(5).optional(),
}).strict();

const bulkStudentsSchema = z.object({
  students: z.array(studentSchema).min(1, 'Send at least one student.').max(500, 'At most 500 students per upload.'),
}).strict();

const STAFF_ROLES = [
  ROLES.COMMITTEE,
  ROLES.INTERNSHIP_INCHARGE,
  ROLES.PROGRAM_INCHARGE,
  ROLES.HOD,
  ROLES.FACULTY_SUPERVISOR,
];

const staffSchema = z.object({
  name,
  email,
  role: z.enum(STAFF_ROLES),
  program: objectId.optional(),
  department: objectId.optional(),
  departments: z.array(objectId).optional(),
  employeeId: z.string().trim().max(30).optional(),
  designation: z.string().trim().max(60).optional(),
}).strict();

const listUsersQuery = z.object({
  role: z.enum(Object.values(ROLES)).optional(),
  program: objectId.optional(),
  department: objectId.optional(),
  status: z.enum(['active', 'inactive']).optional(),
  search: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const statusSchema = z.object({
  status: z.enum(['active', 'inactive']),
  reason: z.string().trim().min(3, 'Give a short reason.').max(300),
}).strict();

module.exports = { studentSchema, bulkStudentsSchema, staffSchema, listUsersQuery, statusSchema };
