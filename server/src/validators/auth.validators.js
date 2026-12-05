const { z, email } = require('./common');
const { PASSWORD_RULE, PASSWORD_RULE_TEXT } = require('../utils/password');
const { STAFF_ROLES } = require('../constants/roles');

// portal = which tab of the login page was used. The login page always sends it:
//   student -> only student accounts may sign in
//   staff   -> only staff accounts, and role must be the account's role
// Without portal (API clients and tests) any active account may sign in.
const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required.').max(128),
  portal: z.enum(['student', 'staff']).optional(),
  role: z.enum(STAFF_ROLES).optional(),
}).strict()
  .refine((d) => d.portal !== 'staff' || d.role, { message: 'Choose your role.', path: ['role'] })
  .refine((d) => d.portal === 'staff' || !d.role, { message: 'A role is only used on the Staff tab.', path: ['role'] });

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.').max(128),
  newPassword: z.string().regex(PASSWORD_RULE, PASSWORD_RULE_TEXT),
}).strict();

module.exports = { loginSchema, changePasswordSchema };
