const { policyMaxima, evaluatorSlotFor, EVALUATORS, OFFICE_MARKS } = require('../../src/constants/marking');
const { MarkingPolicy } = require('../../src/models');
const v = require('../../src/validators/marking.validators');

describe('policyMaxima', () => {
  test.each([
    ['committee_only', undefined, { committeeMax: 20, inchargeMax: 0 }],
    ['incharge_only', undefined, { committeeMax: 0, inchargeMax: 20 }],
    ['shared', 12, { committeeMax: 12, inchargeMax: 8 }],
  ])('%s', (mode, committeeMax, expected) => {
    const m = policyMaxima(mode, committeeMax);
    expect(m).toMatchObject({ ...expected, facultyMax: 40, siteMax: 40 });
    expect(m.committeeMax + m.inchargeMax + m.facultyMax + m.siteMax).toBe(100);
  });
});

describe('evaluator slot comes from the role', () => {
  test('mapping', () => {
    expect(evaluatorSlotFor('committee')).toBe('committee');
    expect(evaluatorSlotFor('internship_incharge')).toBe('incharge');
    expect(evaluatorSlotFor('faculty_supervisor')).toBe('faculty');
    expect(evaluatorSlotFor('hod')).toBeNull();
    expect(evaluatorSlotFor('student')).toBeNull();
  });
  test('every logged-in slot has a permission', () => {
    for (const [slot, e] of Object.entries(EVALUATORS)) if (slot !== 'site') expect(e.permission).toMatch(/^marks:award_/);
  });
});

describe('MarkingPolicy schema refuses totals that do not add up', () => {
  // validate() runs the schema's pre('validate') hook (validateSync() would skip it).
  const errorsOf = async (doc) => {
    try {
      await doc.validate();
      return [];
    } catch (err) {
      return Object.keys(err.errors || {});
    }
  };
  test('valid shared policy', async () => {
    expect(await errorsOf(new MarkingPolicy({ mode: 'shared', committeeMax: 12, inchargeMax: 8 }))).toEqual([]);
  });
  test('office marks not 20', async () => {
    expect(await errorsOf(new MarkingPolicy({ mode: 'shared', committeeMax: 12, inchargeMax: 12 }))).toContain('committeeMax');
  });
  test('faculty not 40', async () => {
    expect(await errorsOf(new MarkingPolicy({ mode: 'committee_only', committeeMax: 20, inchargeMax: 0, facultyMax: 45 }))).toContain('facultyMax');
  });
  test('mode and numbers disagree', async () => {
    expect(await errorsOf(new MarkingPolicy({ mode: 'committee_only', committeeMax: 10, inchargeMax: 10 }))).toContain('mode');
    expect(await errorsOf(new MarkingPolicy({ mode: 'shared', committeeMax: 20, inchargeMax: 0 }))).toContain('mode');
  });
});

describe('marking validators', () => {
  test('shared needs committeeMax between 1 and 19', () => {
    expect(v.policySchema.safeParse({ mode: 'shared' }).success).toBe(false);
    expect(v.policySchema.safeParse({ mode: 'shared', committeeMax: OFFICE_MARKS }).success).toBe(false);
    expect(v.policySchema.safeParse({ mode: 'shared', committeeMax: 12 }).success).toBe(true);
    expect(v.policySchema.safeParse({ mode: 'committee_only' }).success).toBe(true);
  });
  test('marks: whole or half, never negative', () => {
    expect(v.saveMarksSchema.safeParse({ marks: 35.5 }).success).toBe(true);
    expect(v.saveMarksSchema.safeParse({ marks: 35.25 }).success).toBe(false);
    expect(v.saveMarksSchema.safeParse({ marks: -1 }).success).toBe(false);
  });
  test('the evaluator role cannot be sent in the body', () => {
    expect(v.saveMarksSchema.safeParse({ marks: 10, evaluatorRole: 'site' }).success).toBe(false);
  });
  test('a correction needs a reason', () => {
    expect(v.correctionSchema.safeParse({ marks: 30 }).success).toBe(false);
  });
});
