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
  websiteLogo: {
    type: String,
    default: null // URL or path to logo image
  },
  
  // Employee permissions/access control
  employeePermissions: {
    canUploadDocuments: { type: Boolean, default: true },
    canEditOwnDocuments: { type: Boolean, default: true },
    canDeleteOwnDocuments: { type: Boolean, default: false },
    canViewAllDocuments: { type: Boolean, default: true },
    canDownloadDocuments: { type: Boolean, default: true },
    canViewDashboard: { type: Boolean, default: true },
    canViewReports: { type: Boolean, default: false },
    canEditProfile: { type: Boolean, default: true },
    canReceiveNotifications: { type: Boolean, default: true }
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
