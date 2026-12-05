const { z, objectId } = require('./common');
const { POLICY_MODES, OFFICE_MARKS } = require('../constants/marking');

const evaluationParams = z.object({ evaluationId: objectId });

// For "shared" the Incharge picks the Committee's share; the Incharge gets the rest of the 20.
const policySchema = z
  .object({
    mode: z.enum(POLICY_MODES),
    committeeMax: z.coerce.number().int().min(1).max(OFFICE_MARKS - 1).optional(),
  })
  .strict()
  .refine((d) => d.mode !== 'shared' || d.committeeMax !== undefined, {
    message: `For shared, give committeeMax (1 to ${OFFICE_MARKS - 1}); the Incharge gets the rest of ${OFFICE_MARKS}.`,
    path: ['committeeMax'],
  });

// Whole or half marks, e.g. 35 or 35.5.
const marksValue = z.coerce.number().min(0).refine((n) => Number.isInteger(n * 2), { message: 'Use whole or half marks (e.g. 35 or 35.5).' });

const saveMarksSchema = z.object({ marks: marksValue, remarks: z.string().trim().max(1000).optional() }).strict();

const correctionSchema = z
  .object({ marks: marksValue, reason: z.string().trim().min(3, 'Give a short reason.').max(300) })
  .strict();

const booleanString = z.enum(['true', 'false']).transform((v) => v === 'true');
const listResultsQuery = z.object({
  program: objectId.optional(),
  complete: booleanString.optional(),
  released: booleanString.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = { evaluationParams, policySchema, saveMarksSchema, correctionSchema, listResultsQuery };
