const v = require('../../src/validators/assignment.validators');

const ID_A = '64b7f0c2a1b2c3d4e5f60718';
const ID_B = '64b7f0c2a1b2c3d4e5f60719';

describe('assignment validators', () => {
  test('type defaults to primary', () => {
    const r = v.createAssignmentSchema.parse({ facultyId: ID_A, studentIds: [ID_B] });
    expect(r.type).toBe('primary');
  });

  test('empty, duplicate or malformed student lists are refused', () => {
    expect(v.createAssignmentSchema.safeParse({ facultyId: ID_A, studentIds: [] }).success).toBe(false);
    expect(v.createAssignmentSchema.safeParse({ facultyId: ID_A, studentIds: [ID_B, ID_B] }).success).toBe(false);
    expect(v.createAssignmentSchema.safeParse({ facultyId: ID_A, studentIds: ['nope'] }).success).toBe(false);
  });

  test('unknown fields are refused (no sneaking in assignedBy)', () => {
    expect(v.createAssignmentSchema.safeParse({ facultyId: ID_A, studentIds: [ID_B], assignedBy: ID_A }).success).toBe(false);
  });

  test('reassign and end need a reason', () => {
    expect(v.reassignSchema.safeParse({ toFacultyId: ID_A, studentIds: [ID_B] }).success).toBe(false);
    expect(v.reassignSchema.safeParse({ toFacultyId: ID_A, studentIds: [ID_B], reason: 'On leave' }).success).toBe(true);
    expect(v.endAssignmentSchema.safeParse({}).success).toBe(false);
  });

  test('active query flag: defaults to true, accepts "false"', () => {
    expect(v.listAssignmentsQuery.parse({}).active).toBe(true);
    expect(v.listAssignmentsQuery.parse({ active: 'false' }).active).toBe(false);
    expect(v.listAssignmentsQuery.safeParse({ active: 'maybe' }).success).toBe(false);
  });
});
