const jwt = require('jsonwebtoken');
const Settings = require('../models/Settings');

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function roleMiddleware(roles = []) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    next();
  };
}

// Permission middleware - checks employee permissions from settings
function permissionMiddleware(requiredPermission) {
  return async (req, res, next) => {
    try {
      // Admins bypass all permission checks
      if (req.user.role === 'Admin') {
        return next();
      }

      // Get settings to check permissions
      const settings = await Settings.findOne();
      
      if (!settings || !settings.employeePermissions) {
        // If no settings, default to allowing (fail-safe)
        return next();
      }

      // Check if user has the required permission
      if (!settings.employeePermissions[requiredPermission]) {
        return res.status(403).json({ 
          success: false,
          message: 'You do not have permission to perform this action. Contact your administrator.' 
        });
      }

      next();
    } catch (err) {
      console.error('Permission check error:', err);
      res.status(500).json({ 
        success: false,
        message: 'Error checking permissions' 
      });
    }
  };
}

module.exports = { authMiddleware, roleMiddleware, permissionMiddleware };
