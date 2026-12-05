const mongoose = require('mongoose');

// Append-only record of important actions. Nothing in the app may edit or delete it.
const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    actorLabel: { type: String }, // for actors without an account, e.g. "site-supervisor:<email>" or "system"
    actorRole: { type: String },
    action: { type: String, required: true, index: true },
    entityType: { type: String, required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId },
    before: { type: mongoose.Schema.Types.Mixed },
    after: { type: mongoose.Schema.Types.Mixed },
    reason: { type: String },
    ip: { type: String },
    at: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false }
);

auditLogSchema.index({ entityType: 1, entityId: 1 });

function blockChange() {
  throw new Error('Audit logs are append-only and cannot be modified or deleted.');
}

// Block every Mongoose way of changing or removing existing entries.
const blockedQueryOps = [
  'updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndReplace', 'replaceOne',
  'deleteOne', 'deleteMany', 'findOneAndDelete',
];
blockedQueryOps.forEach((op) => auditLogSchema.pre(op, blockChange));
auditLogSchema.pre('save', function onlyNew() {
  if (!this.isNew) blockChange();
});
auditLogSchema.pre('deleteOne', { document: true, query: false }, blockChange);

module.exports = mongoose.model('AuditLog', auditLogSchema);
