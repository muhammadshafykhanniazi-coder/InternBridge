const { z, email } = require('./common');
const { PASSWORD_RULE, PASSWORD_RULE_TEXT } = require('../utils/password');

const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required.').max(128),
}).strict();

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.').max(128),
  newPassword: z.string().regex(PASSWORD_RULE, PASSWORD_RULE_TEXT),
}).strict();

module.exports = { loginSchema, changePasswordSchema };
