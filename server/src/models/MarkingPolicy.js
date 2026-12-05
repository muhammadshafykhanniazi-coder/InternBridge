const mongoose = require('mongoose');
const { POLICY_MODES, OFFICE_MARKS, FACULTY_MARKS, SITE_MARKS } = require('../constants/marking');

// How the 100 marks are split. Exactly one policy is active. Once the first
// mark is entered the policy is locked (lockedAt), so marks already given are
// never re-scaled silently.
const markingPolicySchema = new mongoose.Schema(
  {
    mode: { type: String, enum: POLICY_MODES, required: true },
    committeeMax: { type: Number, required: true, min: 0, max: OFFICE_MARKS },
    inchargeMax: { type: Number, required: true, min: 0, max: OFFICE_MARKS },
    facultyMax: { type: Number, required: true, default: FACULTY_MARKS },
    siteMax: { type: Number, required: true, default: SITE_MARKS },
    version: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true },
    lockedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// The database itself refuses a policy that does not add up.
markingPolicySchema.pre('validate', function checkTotals() {
  if (this.committeeMax + this.inchargeMax !== OFFICE_MARKS) {
    this.invalidate('committeeMax', `Committee and Incharge marks must add up to ${OFFICE_MARKS}.`);
  }
  if (this.facultyMax !== FACULTY_MARKS) this.invalidate('facultyMax', `Faculty marks must be ${FACULTY_MARKS}.`);
  if (this.siteMax !== SITE_MARKS) this.invalidate('siteMax', `Site marks must be ${SITE_MARKS}.`);
  if (this.mode === 'committee_only' && this.inchargeMax !== 0) this.invalidate('mode', 'committee_only gives the Incharge 0 marks.');
  if (this.mode === 'incharge_only' && this.committeeMax !== 0) this.invalidate('mode', 'incharge_only gives the Committee 0 marks.');
  if (this.mode === 'shared' && (this.committeeMax === 0 || this.inchargeMax === 0)) {
    this.invalidate('mode', 'shared gives both the Committee and the Incharge some marks.');
  }
});

// At most one active policy.
markingPolicySchema.index({ isActive: 1 }, { unique: true, partialFilterExpression: { isActive: true }, name: 'one_active_policy' });

module.exports = mongoose.model('MarkingPolicy', markingPolicySchema);
