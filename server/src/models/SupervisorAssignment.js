const mongoose = require('mongoose');

// Links a student to a faculty supervisor. Rows are never deleted: ending an
// assignment sets isActive false and effectiveTo, which keeps the history.
// Step 2 reads it for the faculty scope; Step 3 (assignmentService) writes it.
const supervisorAssignmentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['primary', 'co'], default: 'primary' },
    isActive: { type: Boolean, default: true },
    effectiveFrom: { type: Date, default: Date.now },
    effectiveTo: { type: Date },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reason: { type: String, trim: true },
    endedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    endReason: { type: String, trim: true },
  },
  { timestamps: true }
);

supervisorAssignmentSchema.index({ faculty: 1, isActive: 1 });
supervisorAssignmentSchema.index({ student: 1, isActive: 1 });
// At most one active primary supervisor per student.
supervisorAssignmentSchema.index(
  { student: 1 },
  { unique: true, partialFilterExpression: { isActive: true, type: 'primary' }, name: 'one_active_primary_per_student' }
);

module.exports = mongoose.model('SupervisorAssignment', supervisorAssignmentSchema);
