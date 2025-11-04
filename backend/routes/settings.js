const express = require('express');
const router = express.Router();
const Settings = require('../models/Settings');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Setup multer for logo uploads
const logoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/logos');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'logo-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadLogo = multer({
  storage: logoStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|svg/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files (jpeg, jpg, png, gif, svg) are allowed!'));
    }
  }
});

// Get current settings (authenticated users)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    res.json({ success: true, settings });
  } catch (err) {
    console.error('Error fetching settings:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update settings (admin only)
router.put('/', authMiddleware, roleMiddleware(['Admin']), async (req, res) => {
  try {
    const {
      allowedFileTypes,
      maxFileSize,
      emailNotifications,
      systemName,
      employeePermissions
    } = req.body;

    const settings = await Settings.getSettings();
    
    if (allowedFileTypes) settings.allowedFileTypes = allowedFileTypes;
    if (maxFileSize) settings.maxFileSize = maxFileSize;
    if (emailNotifications) settings.emailNotifications = emailNotifications;
    if (systemName) settings.systemName = systemName;
    if (employeePermissions) settings.employeePermissions = employeePermissions;
    
    settings.updatedBy = req.user.userId;
    await settings.save();

    res.json({ 
      success: true, 
      message: 'Settings updated successfully', 
      settings 
    });
  } catch (err) {
    console.error('Error updating settings:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Reset settings to defaults (admin only)
router.post('/reset', authMiddleware, roleMiddleware(['Admin']), async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    settings.allowedFileTypes = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png', 'txt'];
    settings.maxFileSize = 5 * 1024 * 1024;
    settings.emailNotifications = {
      onUpload: true,
      onStatusChange: true,
      onDelete: true,
      onUserCreation: true
    };
    settings.systemName = 'HSSE Compliance System';
    settings.employeePermissions = {
      canUploadDocuments: true,
      canEditOwnDocuments: true,
      canDeleteOwnDocuments: false,
      canViewAllDocuments: true,
      canDownloadDocuments: true,
      canViewDashboard: true,
      canViewReports: false,
      canEditProfile: true,
      canReceiveNotifications: true
    };
    settings.updatedBy = req.user.userId;
    await settings.save();

    res.json({ 
      success: true, 
      message: 'Settings reset to defaults', 
      settings 
    });
  } catch (err) {
    console.error('Error resetting settings:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Upload website logo (admin only)
router.post('/logo', authMiddleware, roleMiddleware(['Admin']), uploadLogo.single('logo'), async (req, res) => {
  console.log('🖼️ Logo upload endpoint hit!');
  console.log('File:', req.file);
  
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No logo file uploaded' 
      });
    }
    
    const settings = await Settings.getSettings();
    
    // Delete old logo if exists
    if (settings.websiteLogo) {
      const oldLogoPath = path.join(__dirname, '..', settings.websiteLogo);
      if (fs.existsSync(oldLogoPath)) {
        fs.unlinkSync(oldLogoPath);
      }
    }
    
    // Update settings with new logo path
    const logoPath = `/uploads/logos/${req.file.filename}`;
    settings.websiteLogo = logoPath;
    settings.updatedBy = req.user.userId;
    await settings.save();
    
    res.json({ 
      success: true, 
      message: 'Website logo updated successfully',
      settings
    });
  } catch (err) {
    console.error("Error uploading logo:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

console.log('✅ Settings routes loaded: GET /, PUT /, POST /reset, POST /logo');

module.exports = router;

