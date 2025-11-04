const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Invitation = require('../models/Invitation');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { sendWelcomeEmail, sendInvitationEmail } = require('../utils/emailService');

console.log('🔧 Auth routes file loaded');

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, invitationToken } = req.body;
    
    console.log('📝 Registration attempt:', { name, email, hasToken: !!invitationToken });
    
    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Name, email, and password are required' 
      });
    }

    // Check if invitation token is required (direct signup disabled)
    if (!invitationToken) {
      return res.status(400).json({ 
        success: false, 
        message: 'Registration requires an invitation. Please contact your administrator.' 
      });
    }

    // Validate invitation token
    const invitation = await Invitation.findOne({ 
      token: invitationToken,
      email: email.toLowerCase(),
      status: 'pending',
      expiresAt: { $gt: new Date() }
    });

    if (!invitation) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid or expired invitation token.' 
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
      console.log('❌ Email already exists:', email);
      return res.status(400).json({ 
        success: false, 
        message: 'Email already registered' 
      });
    }

    // Create employee user
    const user = new User({ 
      name, 
      email: email.toLowerCase(), 
      password, 
      role: 'Employee'
    });
    
    await user.save();
    console.log('✅ User created:', email);

    // Mark invitation as accepted
    invitation.status = 'accepted';
    await invitation.save();
    
    // Send welcome email
    try {
      const emailResult = await sendWelcomeEmail({
        userEmail: email,
        userName: name,
        role: 'Employee',
        tempPassword: null,
      });
      console.log('📧 Welcome email sent:', emailResult);
    } catch (emailError) {
      console.error('❌ Welcome email failed:', emailError.message);
    }
    
    res.json({ 
      success: true, 
      message: 'Registration successful! You can now login with your credentials.' 
    });
  } catch (err) {
    console.error('❌ Registration error:', err);
    res.status(400).json({ 
      success: false, 
      message: err.message || 'Registration failed' 
    });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    console.log('🔐 Login attempt:', email);
    
    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'Email and password are required' 
      });
    }

    // Find user and include password field for comparison
    const user = await User.findOne({ email: email }).select('+password');
   console.log('🔍 User lookup result:', user ? 'Found' : 'Not Found');
    if (!user) {
      console.log('❌ User not found:', email);
      return res.status(404).json({ 
        success: false,
        message: 'Invalid email or password' 
      });
    }

    console.log('👤 User found:', { email: user.email, role: user.role });

    // Compare password
    const match = await user.comparePassword(password);
    console.log('🔑 Password match:', match);
    
    if (!match) {
      console.log('❌ Password mismatch for:', email);
      return res.status(401).json({ 
        success: false,
        message: 'Invalid email or password' 
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    console.log('✅ Login successful:', email);
    
    res.json({ 
      success: true,
      token, 
      role: user.role, 
      name: user.name,
      email: user.email
    });
  } catch (err) {
    console.error('❌ Login error:', err);
    res.status(500).json({ 
      success: false,
      message: 'Login failed. Please try again.' 
    });
  }
});

// Verify invitation token
router.get('/verify-invitation/:token', async (req, res) => {
  try {
    const invitation = await Invitation.findOne({
      token: req.params.token,
      status: 'pending',
      expiresAt: { $gt: new Date() }
    });

    if (!invitation) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired invitation'
      });
    }

    res.json({
      success: true,
      email: invitation.email
    });
  } catch (err) {
    console.error('Error verifying invitation:', err);
    res.status(500).json({
      success: false,
      message: 'Error verifying invitation'
    });
  }
});

// Test route
router.get('/test-invite', (req, res) => {
  console.log('✅ Test route hit!');
  res.json({ message: 'Test route works!' });
});

// Invite employee (Admin only)
router.post('/invite-employee', authMiddleware, roleMiddleware(['Admin']), async (req, res) => {
  console.log('📨 Invite employee endpoint hit!');
  console.log('User:', req.user);
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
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

    // Check if invitation already exists
    const existingInvitation = await Invitation.findOne({
      email: email.toLowerCase(),
      status: 'pending',
      expiresAt: { $gt: new Date() }
    });

    if (existingInvitation) {
      return res.status(400).json({
        success: false,
        message: 'An active invitation already exists for this email'
      });
    }

    // Generate unique token
    const token = crypto.randomBytes(32).toString('hex');

    // Create invitation (expires in 7 days)
    const invitation = new Invitation({
      email: email.toLowerCase(),
      token,
      invitedBy: req.user.userId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    });

    await invitation.save();

    // Send invitation email
    try {
      const inviteLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/signup?token=${token}&email=${encodeURIComponent(email)}`;
      
      await sendInvitationEmail({
        email: email.toLowerCase(),
        inviteLink,
        invitedBy: req.user.name
      });

      console.log('📧 Invitation sent to:', email);
    } catch (emailError) {
      console.error('❌ Failed to send invitation email:', emailError.message);
      // Don't fail if email fails
    }

    res.json({
      success: true,
      message: 'Invitation sent successfully',
      invitation: {
        email: invitation.email,
        expiresAt: invitation.expiresAt
      }
    });
  } catch (err) {
    console.error('Error sending invitation:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to send invitation'
    });
  }
});

console.log('✅ Auth routes registered: /register, /login, /verify-invitation/:token, /invite-employee');

module.exports = router;
