const mongoose = require('mongoose');
const { DOC_TYPES } = require('../constants/documents');

// When a document type must be handed in by. program null = every program,
// weekNo null = every week (for weekly logs). The most specific deadline wins.
// After the deadline students can only view. The Incharge unlocks by moving
// dueAt (everyone) or by adding an extension for one student.
const deadlineSchema = new mongoose.Schema(
  {
    docType: { type: String, enum: Object.values(DOC_TYPES), required: true },
    program: { type: mongoose.Schema.Types.ObjectId, ref: 'Program', default: null },
    weekNo: { type: Number, default: null },
    dueAt: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    history: [
      {
        _id: false,
        from: Date,
        to: Date,
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reason: String,
        at: { type: Date, default: Date.now },
      },
    ],
    extensions: [
      {
        _id: false,
        student: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
        until: { type: Date, required: true },
        reason: String,
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

deadlineSchema.index({ docType: 1, program: 1, weekNo: 1 }, { unique: true });

module.exports = mongoose.model('Deadline', deadlineSchema);
