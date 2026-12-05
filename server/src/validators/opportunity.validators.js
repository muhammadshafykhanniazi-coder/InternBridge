const { z, objectId } = require('./common');

const opportunityParams = z.object({ opportunityId: objectId });

// Only http(s) links, so a poster can never carry a "javascript:" link.
const link = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    try {
      return ['http:', 'https:'].includes(new URL(v).protocol);
    } catch {
      return false;
    }
  }, { message: 'Enter a full web address starting with https://' });

// In multipart forms arrays arrive as JSON text or a comma list.
const programList = z.preprocess((v) => {
  if (Array.isArray(v)) return v;
  if (typeof v !== 'string' || v.trim() === '') return [];
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return v.split(',').map((s) => s.trim()).filter(Boolean);
  }
}, z.array(objectId));

const optionalDate = z.preprocess((v) => (v === '' || v === null ? undefined : v), z.coerce.date().optional());
const boolText = z.preprocess((v) => (v === 'true' ? true : v === 'false' ? false : v), z.boolean());

const createOpportunitySchema = z
  .object({
    title: z.string().trim().min(3).max(150),
    company: z.string().trim().min(2).max(150),
    description: z.string().trim().max(2000).optional(),
    link,
    programs: programList.optional(),
    closesAt: optionalDate,
  })
  .strict();

const updateOpportunitySchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),
    company: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().max(2000).optional(),
    link: link.optional(),
    programs: programList.optional(),
    closesAt: optionalDate,
    isActive: boolText.optional(),
  })
  .strict();

const listOpportunitiesQuery = z.object({
  includeClosed: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});

module.exports = { opportunityParams, createOpportunitySchema, updateOpportunitySchema, listOpportunitiesQuery };
