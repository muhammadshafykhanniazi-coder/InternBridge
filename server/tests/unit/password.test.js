const { generateTempPassword, PASSWORD_RULE, hashPassword, verifyPassword } = require('../../src/utils/password');

describe('passwords', () => {
  test('temporary passwords always meet the password rule and differ each time', () => {
    const seen = new Set();
    for (let i = 0; i < 200; i += 1) {
      const p = generateTempPassword();
      expect(p).toMatch(PASSWORD_RULE);
      seen.add(p);
    }
    expect(seen.size).toBe(200);
  });

  test('weak passwords fail the rule', () => {
    ['password', 'Password1', 'short1!', 'ALLUPPER1!'].forEach((p) => expect(p).not.toMatch(PASSWORD_RULE));
  });

  test('hash verifies the right password only', async () => {
    const hash = await hashPassword('Good@Pass1');
    expect(hash).not.toContain('Good@Pass1');
    expect(await verifyPassword('Good@Pass1', hash)).toBe(true);
    expect(await verifyPassword('Wrong@Pass1', hash)).toBe(false);
  });
});
