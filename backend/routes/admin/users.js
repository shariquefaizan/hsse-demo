/**
 * Admin Routes - User Management
 * All routes protected by adminOnly middleware
 */

const express = require('express');
const router = express.Router();
const User = require('../../models/User');
const { authMiddleware } = require('../../middleware/auth');
const { adminOnly } = require('../../middleware/roles');

// All routes require authentication + admin role
router.use(authMiddleware, adminOnly);

// Get user statistics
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

// Get all users
router.get('/all', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Create new user (admin only - bypasses invitation requirement)
router.post('/', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    
    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Name, email, and password are required' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid email format' 
      });
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password must be at least 6 characters' 
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'User with this email already exists' 
      });
    }

    // Create new user
    const user = new User({ 
      name, 
      email: email.toLowerCase(), 
      password,
      role: role || 'Employee'
    });
    
    await user.save();
    console.log('✅ User created by admin:', email);
    
    // Return user without password
    const userResponse = user.toObject();
    delete userResponse.password;
    
    res.status(201).json({ 
      success: true, 
      message: 'User created successfully',
      user: userResponse 
    });
  } catch (err) {
    console.error("Error creating user:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update user
router.put('/:id', async (req, res) => {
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

// Delete user
router.delete('/:id', async (req, res) => {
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

console.log('✅ Admin user routes loaded');

module.exports = router;
