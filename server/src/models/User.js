const mongoose = require('mongoose');
const { ROLES } = require('../constants/roles');

// Login identity for every internal person. Role-specific data lives in
// StudentProfile / FacultyProfile, which point back to this document.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false means the hash is never returned unless a query asks for it with .select('+passwordHash')
    passwordHash: { type: String, required: true, select: false },
    role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true, index: true },
    // Copy of the role code, so queries like "all HODs" need no join. Kept in sync by the service layer.
    roleCode: { type: String, required: true, enum: Object.values(ROLES), index: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', index: true },
    program: { type: mongoose.Schema.Types.ObjectId, ref: 'Program', index: true },
    // Internship Incharge only: departments they manage. Empty list means all departments.
    departments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Department' }],
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    mustChangePassword: { type: Boolean, default: true },
    passwordChangedAt: { type: Date },
    // Raising this number signs the user out everywhere: old tokens carry the old number.
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Scope links each role must have (design proposal, section 6).
userSchema.pre('validate', function checkScopeLinks() {
  const needsProgram = [ROLES.PROGRAM_INCHARGE, ROLES.FACULTY_SUPERVISOR, ROLES.STUDENT];
  const needsDepartment = [ROLES.HOD, ROLES.PROGRAM_INCHARGE, ROLES.FACULTY_SUPERVISOR, ROLES.STUDENT];
  if (needsProgram.includes(this.roleCode) && !this.program) {
    this.invalidate('program', `A ${this.roleCode} must belong to a program.`);
  }
  if (needsDepartment.includes(this.roleCode) && !this.department) {
    this.invalidate('department', `A ${this.roleCode} must belong to a department.`);
  }
  if (this.roleCode === ROLES.SITE_SUPERVISOR) {
    this.invalidate('roleCode', 'Site Supervisors do not get user accounts.');
  }
});

// Never send these fields to the browser, even by accident.
userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.passwordHash;
    delete ret.tokenVersion;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
