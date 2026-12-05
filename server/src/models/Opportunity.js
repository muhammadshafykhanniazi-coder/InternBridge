const mongoose = require('mongoose');

// A company link or poster the Internship Incharge posts for students.
// Clicking it takes the student to the company's job page (link).
const opportunitySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    company: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 2000 },
    link: { type: String, required: true, trim: true }, // the job page
    poster: {
      key: String,
      originalName: String,
      mimeType: String,
      size: Number,
    },
    programs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Program' }], // empty = every program
    closesAt: { type: Date },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

opportunitySchema.virtual('hasPoster').get(function hasPoster() {
  return Boolean(this.poster && this.poster.key);
});

opportunitySchema.index({ isActive: 1, closesAt: 1 });

module.exports = mongoose.model('Opportunity', opportunitySchema);
