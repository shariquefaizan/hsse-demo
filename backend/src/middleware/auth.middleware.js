const jwt = require('jsonwebtoken');

/**
 * Verify JWT token from Authorization header
 */
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ 
      success: false,
      message: 'No token provided. Please login.' 
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ 
      success: false,
      message: 'Invalid or expired token. Please login again.' 
    });
  }
}

/**
 * Check if user has required role(s)
 * @param {Array} roles - Array of allowed roles
 */
function roleMiddleware(roles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false,
        message: 'Authentication required' 
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. Insufficient permissions.' 
      });
    }
    
    next();
  };
}

/**
 * Admin only middleware
 */
const adminOnly = roleMiddleware(['Admin']);

/**
 * Admin or Employee middleware
 */
const authenticated = roleMiddleware(['Admin', 'Employee']);

module.exports = { 
  authMiddleware, 
  roleMiddleware,
  adminOnly,
  authenticated
};
