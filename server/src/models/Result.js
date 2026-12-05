const mongoose = require('mongoose');

// A student's computed result. Recalculated by markingService whenever a mark is
// finalized or corrected. Students only see it after the Incharge releases it.
const resultSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true, unique: true },
    total: { type: Number, default: 0 },
    breakdown: { type: mongoose.Schema.Types.Mixed, default: {} }, // { committee: 8, faculty: 35, ... }
    complete: { type: Boolean, default: false, index: true }, // every evaluator the policy needs has finalized
    released: { type: Boolean, default: false, index: true },
    releasedAt: { type: Date },
    releasedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Result', resultSchema);
