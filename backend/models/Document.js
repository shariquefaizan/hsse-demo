const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema({
  filename: String,
  originalName: String,
  mimetype: String,
  size: Number,
  uploader: { type: String, default: 'ComplianceManager' }, // mock persona
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Track who uploaded
  title: String,
  category: String,
  tags: [String],
  status: { type: String, default: 'Uploaded' },
  metadata: Object,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Document', DocumentSchema);
