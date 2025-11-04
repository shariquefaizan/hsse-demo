const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  // File upload settings
  allowedFileTypes: {
    type: [String],
    default: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png', 'txt']
  },
  maxFileSize: {
    type: Number,
    default: 5 * 1024 * 1024, // 5MB in bytes
    min: 1024, // Minimum 1KB
    max: 50 * 1024 * 1024 // Maximum 50MB
  },
  
  // Email notification settings
  emailNotifications: {
    onUpload: { type: Boolean, default: true },
    onStatusChange: { type: Boolean, default: true },
    onDelete: { type: Boolean, default: true },
    onUserCreation: { type: Boolean, default: true }
  },
  
  // System settings
  systemName: {
    type: String,
    default: 'HSSE Compliance System'
  },
  
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Ensure only one settings document exists (singleton pattern)
settingsSchema.statics.getSettings = async function() {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

module.exports = mongoose.model('Settings', settingsSchema);
