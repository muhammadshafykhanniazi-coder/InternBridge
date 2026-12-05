const validate = require('../../src/middleware/validate');
const { loginSchema, changePasswordSchema } = require('../../src/validators/auth.validators');

function run(mw, req) {
  try {
    mw(req, {}, () => {});
    return {};
  } catch (err) {
    return { err };
  }
}

describe('validate middleware', () => {
  test('rejects a bad email with 400 and a field message', () => {
    const { err } = run(validate({ body: loginSchema }), { body: { email: 'nope', password: 'x' } });
    expect(err.status).toBe(400);
    expect(err.details[0].field).toBe('body.email');
  });

  test('rejects unknown fields, so a user cannot sneak in "role": "hod"', () => {
    const { err } = run(validate({ body: loginSchema }), { body: { email: 'a@b.com', password: 'x', role: 'hod' } });
    expect(err.status).toBe(400);
  });

  test('normalizes email to lower case', () => {
    const req = { body: { email: 'Ali@University.edu.pk', password: 'x' } };
    run(validate({ body: loginSchema }), req);
    expect(req.body.email).toBe('ali@university.edu.pk');
  });

  test('rejects a weak new password', () => {
    const { err } = run(validate({ body: changePasswordSchema }), { body: { currentPassword: 'x', newPassword: 'weak' } });
    expect(err.status).toBe(400);
  });
});
