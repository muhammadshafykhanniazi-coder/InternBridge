const mongoose = require('mongoose');

// A secure link that lets a Site Supervisor (who has no account) mark one student.
// Only the SHA-256 hash of the token is stored. If the database leaked, the
// stored hashes could not be turned back into working links.
const siteLinkSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentProfile', required: true, index: true },
    siteSupervisorName: { type: String, required: true },
    siteSupervisorEmail: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    usedAt: { type: Date, default: null }, // set when the marks are finalized: the link then stops working
    lastOpenedAt: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

siteLinkSchema.virtual('state').get(function state() {
  if (this.usedAt) return 'used';
  if (this.revokedAt) return 'revoked';
  if (this.expiresAt <= new Date()) return 'expired';
  return 'active';
});

siteLinkSchema.set('toJSON', {
  virtuals: true,
  transform(doc, ret) {
    delete ret.tokenHash; // never send the hash out
    return ret;
  },
});

module.exports = mongoose.model('SiteLink', siteLinkSchema);
