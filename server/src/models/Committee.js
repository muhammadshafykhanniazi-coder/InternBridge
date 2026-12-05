const mongoose = require('mongoose');

// An internship committee covers one or more programs. Its members see only
// students of those programs (design proposal, decision 2).
const committeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    programs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Program' }],
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

committeeSchema.index({ members: 1, isActive: 1 });
committeeSchema.index({ programs: 1 });

module.exports = mongoose.model('Committee', committeeSchema);
