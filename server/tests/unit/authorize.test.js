const { authorizePermission, authorizeRole, anyAuthenticated } = require('../../src/middleware/authorize');
const { P } = require('../../src/constants/permissions');

function run(mw, req) {
  let called = false;
  try {
    mw(req, {}, () => {
      called = true;
    });
    return { called };
  } catch (err) {
    return { called, err };
  }
}

describe('authorizePermission', () => {
  const guard = authorizePermission(P.USERS_MANAGE);

  test('no user means 401', () => {
    const { err } = run(guard, {});
    expect(err.status).toBe(401);
  });

  test('user without the permission gets 403 (deny by default)', () => {
    const { err, called } = run(guard, { user: { roleCode: 'hod' }, permissions: new Set([P.PROFILE_READ]) });
    expect(called).toBe(false);
    expect(err.status).toBe(403);
  });

  test('user with the permission passes', () => {
    const { err, called } = run(guard, { user: { roleCode: 'internship_incharge' }, permissions: new Set([P.USERS_MANAGE]) });
    expect(err).toBeUndefined();
    expect(called).toBe(true);
  });

  test('any one of several permissions is enough', () => {
    const either = authorizePermission(P.PROFILE_READ, P.PROFILE_READ_OWN);
    const { called } = run(either, { user: { roleCode: 'student' }, permissions: new Set([P.PROFILE_READ_OWN]) });
    expect(called).toBe(true);
  });

  test('a typo in a permission name crashes at startup, not at runtime', () => {
    expect(() => authorizePermission('users:mange')).toThrow(/unknown permission/);
  });
});

describe('authorizeRole', () => {
  test('wrong role gets 403', () => {
    const { err } = run(authorizeRole('hod'), { user: { roleCode: 'student' } });
    expect(err.status).toBe(403);
  });

  test('right role passes', () => {
    const { called } = run(authorizeRole('hod', 'program_incharge'), { user: { roleCode: 'hod' } });
    expect(called).toBe(true);
  });

  test('unknown role name crashes at startup', () => {
    expect(() => authorizeRole('admin')).toThrow(/unknown role/);
  });
});

describe('anyAuthenticated', () => {
  test('rejects a missing user with 401', () => {
    expect(run(anyAuthenticated, {}).err.status).toBe(401);
  });
});
