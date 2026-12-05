const mongoose = require('mongoose');
const { ROLES, SCOPE_TYPES } = require('../constants/roles');

const roleSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, enum: Object.values(ROLES) },
    name: { type: String, required: true },
    scopeType: { type: String, required: true, enum: [...new Set(Object.values(SCOPE_TYPES))] },
    permissions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Permission' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Role', roleSchema);
