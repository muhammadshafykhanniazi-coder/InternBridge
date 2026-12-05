const { portalProblem } = require('../../src/services/authService');
const { loginSchema } = require('../../src/validators/auth.validators');

const student = { roleCode: 'student' };
const hod = { roleCode: 'hod' };

describe('login tabs', () => {
  test('no tab given (API clients): anyone may sign in', () => {
    expect(portalProblem(student)).toBeNull();
    expect(portalProblem(hod)).toBeNull();
  });

  test('students only on the Student tab, staff only on the Staff tab', () => {
    expect(portalProblem(student, 'student')).toBeNull();
    expect(portalProblem(student, 'staff', 'hod')).toMatch(/Student tab/);
    expect(portalProblem(hod, 'student')).toMatch(/Staff tab/);
  });

  test('on the Staff tab the picked role must match', () => {
    expect(portalProblem(hod, 'staff', 'hod')).toBeNull();
    expect(portalProblem(hod, 'staff', 'faculty_supervisor')).toBe('This account is not registered as Faculty Supervisor. Choose the role that matches your account.');
  });

  test('schema: Staff tab needs a staff role; Student tab takes no role', () => {
    const base = { email: 'a@uni.edu.pk', password: 'x' };
    expect(loginSchema.safeParse(base).success).toBe(true);
    expect(loginSchema.safeParse({ ...base, portal: 'student' }).success).toBe(true);
    expect(loginSchema.safeParse({ ...base, portal: 'staff', role: 'committee' }).success).toBe(true);
    expect(loginSchema.safeParse({ ...base, portal: 'staff' }).success).toBe(false);
    expect(loginSchema.safeParse({ ...base, portal: 'staff', role: 'student' }).success).toBe(false);
    expect(loginSchema.safeParse({ ...base, portal: 'student', role: 'hod' }).success).toBe(false);
    expect(loginSchema.safeParse({ ...base, portal: 'admin' }).success).toBe(false);
  });
});
