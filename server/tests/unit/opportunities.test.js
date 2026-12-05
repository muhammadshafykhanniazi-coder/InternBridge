const { profileCompleteness } = require('../../src/utils/profileCompleteness');
const { createOpportunitySchema, updateOpportunitySchema } = require('../../src/validators/opportunity.validators');

const id = '64b7f0c2a1b2c3d4e5f60718';

describe('profileCompleteness', () => {
  test('empty or missing profile is 0%', () => {
    expect(profileCompleteness(null).percent).toBe(0);
    expect(profileCompleteness({}).percent).toBe(0);
  });
  test('each of the 5 items is worth 20%', () => {
    expect(profileCompleteness({ phone: '1', cnic: '2' }).percent).toBe(40);
    expect(profileCompleteness({ skills: ['a', 'b'] }).percent).toBe(0);
    expect(profileCompleteness({ phone: '1', cnic: '2', skills: ['a', 'b', 'c'], cvFileKey: 'x', photoFileKey: 'y' }).percent).toBe(100);
  });
  test('lists the missing items', () => {
    const missing = profileCompleteness({ phone: '1' }).items.filter((i) => !i.done).map((i) => i.key);
    expect(missing).toEqual(['cnic', 'skills', 'cv', 'photo']);
  });
});

describe('opportunity validators', () => {
  const base = { title: 'Intern', company: 'Acme', link: 'https://acme.example/jobs' };
  test('accepts a normal post and reads programs from JSON or comma text', () => {
    expect(createOpportunitySchema.parse({ ...base, programs: JSON.stringify([id]) }).programs).toEqual([id]);
    expect(createOpportunitySchema.parse({ ...base, programs: `${id}, ${id}` }).programs).toEqual([id, id]);
    expect(createOpportunitySchema.parse({ ...base, programs: '' }).programs).toEqual([]);
  });
  test('refuses non-web links', () => {
    expect(createOpportunitySchema.safeParse({ ...base, link: 'javascript:alert(1)' }).success).toBe(false);
    expect(createOpportunitySchema.safeParse({ ...base, link: 'acme.example' }).success).toBe(false);
  });
  test('empty closing date means no closing date; "false" text means false', () => {
    expect(createOpportunitySchema.parse({ ...base, closesAt: '' }).closesAt).toBeUndefined();
    expect(updateOpportunitySchema.parse({ isActive: 'false' }).isActive).toBe(false);
  });
  test('unknown fields are refused', () => {
    expect(createOpportunitySchema.safeParse({ ...base, createdBy: id }).success).toBe(false);
  });
});
