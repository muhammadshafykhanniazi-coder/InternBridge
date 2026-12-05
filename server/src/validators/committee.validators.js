const { z, objectId } = require('./common');

const committeeParams = z.object({ committeeId: objectId });

const createCommitteeSchema = z.object({
  name: z.string().trim().min(2).max(120),
  programs: z.array(objectId).min(1, 'Pick at least one program.'),
  members: z.array(objectId).default([]),
}).strict();

const updateCommitteeSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    programs: z.array(objectId).min(1).optional(),
    members: z.array(objectId).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Send at least one field.' });

module.exports = { committeeParams, createCommitteeSchema, updateCommitteeSchema };
