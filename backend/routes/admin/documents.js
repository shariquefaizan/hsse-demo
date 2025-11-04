/**
 * Admin Routes - Document Management
 * Protected by adminOnly middleware
 * Admin can see and manage ALL documents
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Document = require('../../models/Document');
const User = require('../../models/User');
const fs = require('fs');
const { authMiddleware } = require('../../middleware/auth');
const { adminOnly } = require('../../middleware/roles');
const { sendDocumentUploadNotification, sendDocumentStatusNotification, sendDocumentDeletedNotification } = require('../../utils/emailService');

// All routes require authentication + admin role
router.use(authMiddleware, adminOnly);

// Secure file upload configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../..', 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const sanitized = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const ext = path.extname(sanitized);
    const basename = path.basename(sanitized, ext);
    cb(null, Date.now() + '-' + basename.substring(0, 50) + ext);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf|doc|docx|xls|xlsx|txt/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  
  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, PDF, DOC, DOCX, XLS, XLSX, TXT are allowed.'));
  }
};

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter
});

function autoTagAndStatus(filename, category, title) {
  const tags = [];
  const lower = (filename + ' ' + category + ' ' + title).toLowerCase();
  if (lower.includes('safety') || lower.includes('hsse')) tags.push('safety');
  if (lower.includes('environment') || lower.includes('env')) tags.push('environment');
  if (lower.includes('incident') || lower.includes('accident')) tags.push('incident');
  if (lower.includes('.pdf') || lower.includes('form')) tags.push('form');
  if (tags.length === 0) tags.push('general');
  const status = tags.includes('incident') ? 'Action Required' : 'Pending Review';
  return { tags, status };
}

// Upload document (admin can upload on behalf of others)
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    console.log('📤 Admin upload request received');
    console.log('File:', req.file ? req.file.originalname : 'NO FILE');
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded. Please select a file.'
      });
    }
    
    const file = req.file;
    const { title, category, metadata } = req.body;
    const parsedMeta = metadata ? JSON.parse(metadata) : {};
    const { tags, status } = autoTagAndStatus(file.originalname, category || '', title || '');
    
    const doc = new Document({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      title,
      category,
      tags,
      status,
      metadata: parsedMeta,
      uploadedBy: req.user.userId,
    });
    
    await doc.save();
    console.log('✅ Document saved:', doc._id);
    
    // Send email notification
    try {
      const user = await User.findById(req.user.userId);
      if (user && user.email) {
        await sendDocumentUploadNotification({
          userEmail: user.email,
          userName: user.name,
          documentTitle: title,
          category: category,
        });
        console.log('📧 Email sent to:', user.email);
      }
    } catch (emailError) {
      console.error('❌ Email notification failed:', emailError.message);
    }
    
    res.json({
      success: true,
      document: doc,
      fileUrl: `${process.env.BASE_URL}/uploads/${file.filename}`
    });
  } catch (err) {
    console.error('❌ Upload error:', err);
    res.status(500).json({ 
      success: false, 
      message: err.message || 'Upload failed', 
      error: err.message 
    });
  }
});

// Multer error handling
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size is 5MB.'
      });
    }
    return res.status(400).json({
      success: false,
      message: error.message
    });
  } else if (error) {
    return res.status(400).json({
      success: false,
      message: error.message || 'Upload failed'
    });
  }
  next();
});

// Get all documents (admin sees everything)
router.get('/', async (req, res) => {
  try {
    const { category, status, search, startDate, endDate, page = 1, limit = 10, uploadedBy } = req.query;
    
    const filter = {};
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (uploadedBy) filter.uploadedBy = uploadedBy; // Admin can filter by user
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { originalName: { $regex: search, $options: 'i' } }
      ];
    }
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }
    
    const total = await Document.countDocuments(filter);
    
    const documents = await Document.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('uploadedBy', 'name email');
    
    const categories = await Document.distinct('category');
    const statuses = await Document.distinct('status');
    
    res.json({ 
      success: true, 
      documents,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit),
      filters: {
        categories,
        statuses
      }
    });
  } catch (err) {
    console.error("Error fetching documents:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update any document (admin)
router.put('/:id', upload.single('file'), async (req, res) => {
  try {
    const { title, category, status, metadata } = req.body;
    const parsedMeta = metadata ? JSON.parse(metadata) : {};

    const oldDoc = await Document.findById(req.params.id);
    if (!oldDoc) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    const updateData = { title, category, status, metadata: parsedMeta };

    if (req.file) {
      updateData.filename = req.file.filename;
      updateData.originalName = req.file.originalname;
      updateData.mimetype = req.file.mimetype;
      updateData.size = req.file.size;
    }

    const updated = await Document.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    // Send email notification if status changed
    if (status && status !== oldDoc.status) {
      try {
        const user = await User.findById(req.user.userId);
        if (user && user.email) {
          await sendDocumentStatusNotification({
            userEmail: user.email,
            userName: user.name,
            documentTitle: updated.title,
            oldStatus: oldDoc.status,
            newStatus: status,
          });
        }
      } catch (emailError) {
        console.error('Email notification failed:', emailError.message);
      }
    }

    res.json({ success: true, message: 'Document updated successfully', document: updated });
  } catch (err) {
    console.error('Error updating document:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete any document (admin)
router.delete('/:id', async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc)
      return res.status(404).json({ success: false, message: 'Document not found' });

    const filePath = path.join(__dirname, '../..', 'uploads', doc.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    // Send email notification
    try {
      const user = await User.findById(req.user.userId);
      if (user && user.email) {
        await sendDocumentDeletedNotification({
          userEmail: user.email,
          userName: user.name,
          documentTitle: doc.title,
        });
      }
    } catch (emailError) {
      console.error('Email notification failed:', emailError.message);
    }

    await doc.deleteOne();

    res.json({ success: true, message: 'Document deleted successfully' });
  } catch (err) {
    console.error('Error deleting document:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Bulk delete documents (admin)
router.post('/bulk-delete', async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'No document IDs provided' });
    }

    const docs = await Document.find({ _id: { $in: ids } });
    
    // Delete files
    docs.forEach(doc => {
      const filePath = path.join(__dirname, '../..', 'uploads', doc.filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });

    await Document.deleteMany({ _id: { $in: ids } });

    res.json({ 
      success: true, 
      message: `${docs.length} document(s) deleted successfully`,
      deletedCount: docs.length
    });
  } catch (err) {
    console.error('Error bulk deleting documents:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Bulk status update (admin)
router.post('/bulk-status', async (req, res) => {
  try {
    const { ids, status } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'No document IDs provided' });
    }

    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required' });
    }

    const result = await Document.updateMany(
      { _id: { $in: ids } },
      { $set: { status } }
    );

    res.json({ 
      success: true, 
      message: `${result.modifiedCount} document(s) status updated to ${status}`,
      modifiedCount: result.modifiedCount
    });
  } catch (err) {
    console.error('Error bulk updating status:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

console.log('✅ Admin document routes loaded');

module.exports = router;
