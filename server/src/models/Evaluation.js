const mongoose = require('mongoose');
const { EVALUATORS } = require('../constants/marking');

// One evaluator's marks for one student. The total is computed from these rows
// (see Result), never typed in. A finalized row is read-only; only the
// Internship Incharge can correct it, with a reason, and the old value is kept.
const evaluationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    evaluatorRole: { type: String, enum: Object.keys(EVALUATORS), required: true },
    evaluator: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // empty for the Site Supervisor (token link)
    evaluatorLabel: { type: String }, // e.g. the site supervisor's name
    policy: { type: mongoose.Schema.Types.ObjectId, ref: 'MarkingPolicy', required: true },
    marks: { type: Number, required: true, min: 0 },
    maxMarks: { type: Number, required: true, min: 0 },
    remarks: { type: String, trim: true },
    status: { type: String, enum: ['draft', 'finalized'], default: 'draft', index: true },
    finalizedAt: { type: Date },
    history: [
      {
        _id: false,
        from: Number,
        to: Number,
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reason: String,
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

evaluationSchema.pre('validate', function checkRange() {
  if (this.marks > this.maxMarks) this.invalidate('marks', `Marks cannot be more than ${this.maxMarks}.`);
});

// One Committee mark, one Incharge mark, one Faculty mark and one Site mark per student.
evaluationSchema.index({ student: 1, evaluatorRole: 1 }, { unique: true });

module.exports = mongoose.model('Evaluation', evaluationSchema);
