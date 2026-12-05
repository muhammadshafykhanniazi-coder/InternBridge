const mongoose = require('mongoose');

const permissionSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, match: /^[a-z_]+:[a-z_]+$/ },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Permission', permissionSchema);
