const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Setup multer for profile photo uploads
const profileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/profiles');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadProfile = multer({
  storage: profileStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files (jpeg, jpg, png, gif) are allowed!'));
    }
  }
});

// Get user statistics (existing)
router.get('/', async (req, res) => {
  try {
    const total = await User.countDocuments();
    const byRole = await User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]);
    const roles = { Admin: 0, Employee: 0 };
    byRole.forEach(r => { roles[r._id] = r.count; });
    res.json({ success: true, total, roles });
  } catch (err) {
    console.error("Error fetching user stats:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get all users (admin only)
router.get('/all', authMiddleware, roleMiddleware(['Admin']), async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update user (admin only)
router.put('/:id', authMiddleware, roleMiddleware(['Admin']), async (req, res) => {
  try {
    const { name, email, role } = req.body;
    
    // Check if target user is Admin
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    if (targetUser.role === 'Admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Cannot modify Admin users' 
      });
    }
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, role },
      { new: true }
    ).select('-password');
    
    res.json({ success: true, user });
  } catch (err) {
    console.error("Error updating user:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete user (admin only)
router.delete('/:id', authMiddleware, roleMiddleware(['Admin']), async (req, res) => {
  try {
    // Check if target user is Admin
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    if (targetUser.role === 'Admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Cannot delete Admin users' 
      });
    }
    
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    console.error("Error deleting user:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update own profile (any authenticated user)
router.put('/profile/me', authMiddleware, async (req, res) => {
  console.log('📝 Profile update endpoint hit!');
  console.log('User:', req.user);
  console.log('Body:', req.body);
  
  try {
    const { name, email } = req.body;
    
    // Check if email is being changed and if it already exists
    if (email && email !== req.user.email) {
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser && existingUser._id.toString() !== req.user.userId) {
        return res.status(400).json({ 
          success: false, 
          message: 'Email already in use by another user' 
        });
      }
    }
    
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email.toLowerCase();
    
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      updateData,
      { new: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    res.json({ success: true, user });
  } catch (err) {
    console.error("Error updating profile:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Change own password (any authenticated user)
router.put('/password/me', authMiddleware, async (req, res) => {
  console.log('🔒 Password change endpoint hit!');
  console.log('User:', req.user);
  
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        success: false, 
        message: 'Current password and new password are required' 
      });
    }
    
    // Get user with password
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ 
        success: false, 
        message: 'Current password is incorrect' 
      });
    }
    
    // Update password
    user.password = newPassword;
    await user.save();
    
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    console.error("Error changing password:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Upload profile photo (any authenticated user)
router.post('/profile/photo', authMiddleware, uploadProfile.single('photo'), async (req, res) => {
  console.log('📷 Profile photo upload endpoint hit!');
  console.log('User:', req.user);
  console.log('File:', req.file);
  
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No photo file uploaded' 
      });
    }
    
    // Delete old photo if exists
    const user = await User.findById(req.user.userId);
    if (user.profilePhoto) {
      const oldPhotoPath = path.join(__dirname, '..', user.profilePhoto);
      if (fs.existsSync(oldPhotoPath)) {
        fs.unlinkSync(oldPhotoPath);
      }
    }
    
    // Update user with new photo path
    const photoPath = `/uploads/profiles/${req.file.filename}`;
    user.profilePhoto = photoPath;
    await user.save();
    
    res.json({ 
      success: true, 
      message: 'Profile photo updated successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePhoto: user.profilePhoto
      }
    });
  } catch (err) {
    console.error("Error uploading profile photo:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

console.log('✅ User routes loaded: /profile/me, /password/me, /profile/photo');

module.exports = router;

