const { studentFilterFor, facultyFilterFor, withinScope, MATCH_NOTHING } = require('../../src/services/scopeService');

const ctx = (over = {}) => ({
  userId: 'U1',
  program: 'BSCS',
  department: 'CS',
  departments: [],
  committeePrograms: [],
  assignedStudentIds: [],
  ...over,
});

describe('studentFilterFor', () => {
  test('student sees only their own profile', () => {
    expect(studentFilterFor('own', ctx())).toEqual({ user: 'U1' });
  });

  test('Program Incharge sees their program', () => {
    expect(studentFilterFor('program', ctx())).toEqual({ program: 'BSCS' });
  });

  test('HOD sees their department', () => {
    expect(studentFilterFor('department', ctx())).toEqual({ department: 'CS' });
  });

  test('faculty sees assigned students only', () => {
    expect(studentFilterFor('assigned', ctx({ assignedStudentIds: ['S1', 'S2'] }))).toEqual({ _id: { $in: ['S1', 'S2'] } });
  });

  test('committee sees its programs', () => {
    expect(studentFilterFor('committee_programs', ctx({ committeePrograms: ['BSCS', 'BSSE'] }))).toEqual({
      program: { $in: ['BSCS', 'BSSE'] },
    });
  });

  test('Incharge with no department list sees everything; with a list, only those', () => {
    expect(studentFilterFor('all', ctx())).toEqual({});
    expect(studentFilterFor('all', ctx({ departments: ['EE'] }))).toEqual({ department: { $in: ['EE'] } });
  });

  test.each([
    ['program', { program: null }],
    ['department', { department: null }],
    ['assigned', { assignedStudentIds: [] }],
    ['committee_programs', { committeePrograms: [] }],
    ['token', {}],
    ['something-new', {}],
  ])('deny by default: %s with missing links matches nothing', (type, over) => {
    expect(studentFilterFor(type, ctx(over))).toEqual(MATCH_NOTHING);
  });
});

describe('facultyFilterFor', () => {
  test('Program Incharge sees faculty of their program, HOD of their department', () => {
    expect(facultyFilterFor('program', ctx())).toEqual({ program: 'BSCS' });
    expect(facultyFilterFor('department', ctx())).toEqual({ department: 'CS' });
  });

  test('students see no faculty profiles', () => {
    expect(facultyFilterFor('own', ctx())).toEqual(MATCH_NOTHING);
  });
});

describe('withinScope', () => {
  test('user filters are ANDed with the scope, so they cannot widen it', () => {
    expect(withinScope({ program: 'BSCS' }, { program: 'BSEE' })).toEqual({ $and: [{ program: 'BSCS' }, { program: 'BSEE' }] });
  });

  test('empty parts are dropped', () => {
    expect(withinScope({}, { semester: 5 })).toEqual({ semester: 5 });
    expect(withinScope({ program: 'BSCS' }, {})).toEqual({ program: 'BSCS' });
    expect(withinScope({}, {})).toEqual({});
  });
});
