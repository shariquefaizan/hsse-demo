const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema({
  filename: String,
  originalName: String,
  mimetype: String,
  size: Number,
  uploader: { type: String, default: 'ComplianceManager' },
  title: String,
  category: String,
  tags: [String],
  status: { type: String, default: 'Uploaded' },
  metadata: Object,
}, {
  timestamps: true
});

module.exports = mongoose.model('Document', DocumentSchema);
