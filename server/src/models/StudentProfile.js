const mongoose = require('mongoose');
const { INTERNSHIP_STATUSES } = require('../constants/internshipStatus');

const studentProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    // Academic fields: only staff with profile:update_academic may change these.
    regNo: { type: String, required: true, unique: true, uppercase: true, trim: true },
    program: { type: mongoose.Schema.Types.ObjectId, ref: 'Program', required: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    semester: { type: Number, min: 1, max: 12, required: true },
    section: { type: String, trim: true, uppercase: true, default: 'A' },
    // Personal fields: the student fills these in (Step 8 adds the completeness bar).
    phone: { type: String, trim: true },
    cnic: { type: String, trim: true },
    cgpa: { type: Number, min: 0, max: 4 },
    skills: [{ type: String, trim: true }],
    cvFileKey: { type: String },
    photoFileKey: { type: String },
    // seeking / interning / rejected: see constants/internshipStatus.js.
    internshipStatus: { type: String, enum: INTERNSHIP_STATUSES, default: 'seeking', index: true },
  },
  { timestamps: true }
);

studentProfileSchema.index({ program: 1, semester: 1, section: 1 });

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
