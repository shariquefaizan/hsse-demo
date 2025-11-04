/**
 * Employee-Only Middleware
 * Ensures only users with 'Employee' role can access protected routes
 * (Admin typically has access to both admin and employee routes)
 */

const employeeOnly = (req, res, next) => {
  // Check if user exists (should be set by authMiddleware)
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  // Allow both Employee and Admin roles
  if (req.user.role !== 'Employee' && req.user.role !== 'Admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Employee privileges required.'
    });
  }

  next();
};

module.exports = employeeOnly;
