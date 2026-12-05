const { z, objectId } = require('./common');
const { INTERNSHIP_STATUSES } = require('../constants/internshipStatus');

const studentParams = z.object({ studentId: objectId });
const facultyParams = z.object({ facultyId: objectId });

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

const listStudentsQuery = z.object({
  program: objectId.optional(),
  department: objectId.optional(),
  semester: z.coerce.number().int().min(1).max(12).optional(),
  section: z.string().trim().max(5).optional(),
  internshipStatus: z.enum(INTERNSHIP_STATUSES).optional(),
  search: z.string().trim().max(60).optional(),
  ...pagination,
});

const listFacultyQuery = z.object({
  program: objectId.optional(),
  department: objectId.optional(),
  ...pagination,
});

// Staff-only academic change. A reason is required because it goes into the audit log.
const academicUpdateSchema = z
  .object({
    regNo: z.string().trim().min(3).max(30).optional(),
    program: objectId.optional(),
    semester: z.coerce.number().int().min(1).max(12).optional(),
    section: z.string().trim().max(5).optional(),
    reason: z.string().trim().min(3, 'Give a short reason.').max(300),
  })
  .strict()
  .refine((d) => d.regNo || d.program || d.semester || d.section, { message: 'Change at least one field.' });

// Fields a student may edit about themself. Anything else (regNo, program, ...) is refused with 400.
const ownProfileSchema = z
  .object({
    phone: z.string().trim().regex(/^\+?[0-9 -]{7,20}$/, 'Enter a valid phone number.').optional(),
    cnic: z.string().trim().regex(/^\d{5}-?\d{7}-?\d$/, 'CNIC must look like 12345-1234567-1.').optional(),
    skills: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Send at least one field.' });

module.exports = { studentParams, facultyParams, listStudentsQuery, listFacultyQuery, academicUpdateSchema, ownProfileSchema };
