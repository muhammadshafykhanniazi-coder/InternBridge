const { staffEmail } = require('../../src/seed/seedDemo');
const { checkStaffEmail } = require('../../src/services/userService');
const env = require('../../src/config/env');

const D = env.staffEmailDomain; // comsats.edu.pk unless STAFF_EMAIL_DOMAIN is set

describe('staff emails: firstname.lastname@staff domain', () => {
  test('demo staff get their email from their name (titles and roles dropped)', () => {
    expect(staffEmail('Dr Kamran Javed (Internship Incharge)')).toBe(`kamran.javed@${D}`);
    expect(staffEmail('Ms Hira Shah (Faculty)')).toBe(`hira.shah@${D}`);
    expect(staffEmail('Ayesha Khan (Committee)')).toBe(`ayesha.khan@${D}`);
    expect(staffEmail('Prof. Muhammad Ali Raza')).toBe(`muhammad.raza@${D}`);
  });

  test('new staff accounts must follow the format', () => {
    expect(() => checkStaffEmail(`ayesha.khan@${D}`)).not.toThrow();
    expect(() => checkStaffEmail(`ali.khan2@${D}`)).not.toThrow();
    for (const bad of [`ayesha@${D}`, 'ayesha.khan@gmail.com', `ayesha_khan@${D}`, `.khan@${D}`]) {
      expect(() => checkStaffEmail(bad)).toThrow(`Staff email must look like firstname.lastname@${D}.`);
    }
  });
});
