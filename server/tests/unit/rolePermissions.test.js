const { ROLE_PERMISSIONS } = require('../../src/constants/rolePermissions');
const { ALL_PERMISSIONS, P, isWritePermission } = require('../../src/constants/permissions');
const { ROLES } = require('../../src/constants/roles');

describe('role-permission matrix', () => {
  test('every role in the system has an entry', () => {
    expect(Object.keys(ROLE_PERMISSIONS).sort()).toEqual(Object.values(ROLES).sort());
  });

  test('every permission listed for a role is a known permission', () => {
    for (const codes of Object.values(ROLE_PERMISSIONS)) {
      codes.forEach((c) => expect(ALL_PERMISSIONS).toContain(c));
    }
  });

  test('HOD is strictly read-only (acceptance test 11)', () => {
    const writes = ROLE_PERMISSIONS[ROLES.HOD].filter(isWritePermission);
    expect(writes).toEqual([]);
  });

  test('student cannot review documents, award or correct marks (acceptance test 2)', () => {
    const student = ROLE_PERMISSIONS[ROLES.STUDENT];
    [P.DOCUMENTS_REVIEW, P.MARKS_AWARD_COMMITTEE, P.MARKS_AWARD_INCHARGE, P.MARKS_AWARD_FACULTY, P.MARKS_CORRECT].forEach((c) =>
      expect(student).not.toContain(c)
    );
  });

  test('student permissions are all "own" or read-only board access', () => {
    const allowedNonOwn = [P.OPPORTUNITIES_READ];
    ROLE_PERMISSIONS[ROLES.STUDENT].forEach((c) => {
      expect(c.endsWith('_own') || allowedNonOwn.includes(c)).toBe(true);
    });
  });

  test('Program Incharge cannot award marks unless explicitly granted', () => {
    const pi = ROLE_PERMISSIONS[ROLES.PROGRAM_INCHARGE];
    expect(pi.filter((c) => c.startsWith('marks:award'))).toEqual([]);
  });

  test('each evaluator can only award its own component', () => {
    expect(ROLE_PERMISSIONS[ROLES.COMMITTEE]).toContain(P.MARKS_AWARD_COMMITTEE);
    expect(ROLE_PERMISSIONS[ROLES.COMMITTEE]).not.toContain(P.MARKS_AWARD_INCHARGE);
    expect(ROLE_PERMISSIONS[ROLES.INTERNSHIP_INCHARGE]).toContain(P.MARKS_AWARD_INCHARGE);
    expect(ROLE_PERMISSIONS[ROLES.INTERNSHIP_INCHARGE]).not.toContain(P.MARKS_AWARD_FACULTY);
    expect(ROLE_PERMISSIONS[ROLES.FACULTY_SUPERVISOR]).toContain(P.MARKS_AWARD_FACULTY);
    expect(ROLE_PERMISSIONS[ROLES.FACULTY_SUPERVISOR]).not.toContain(P.MARKS_AWARD_COMMITTEE);
  });

  test('only the Internship Incharge manages users and the marking policy', () => {
    for (const [role, codes] of Object.entries(ROLE_PERMISSIONS)) {
      const isIncharge = role === ROLES.INTERNSHIP_INCHARGE;
      expect(codes.includes(P.USERS_MANAGE)).toBe(isIncharge);
      expect(codes.includes(P.POLICY_MANAGE)).toBe(isIncharge);
    }
  });

  test('Site Supervisor has no account permissions', () => {
    expect(ROLE_PERMISSIONS[ROLES.SITE_SUPERVISOR]).toEqual([]);
  });
});
