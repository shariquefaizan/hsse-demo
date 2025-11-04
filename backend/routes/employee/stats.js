/**
 * Employee Routes - Statistics
 * Protected by employeeOnly middleware
 * Returns employee's own statistics only
 */

const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../../middleware/auth');
const { employeeOnly } = require('../../middleware/roles');
const employeeStatsController = require('../../src/controllers/employee.stats.controller');

// All routes require authentication + employee role (or admin)
router.use(authMiddleware, employeeOnly);

// GET /api/employee/stats - Get employee's own statistics
router.get('/', employeeStatsController.getEmployeeStats);

console.log('✅ Employee stats routes loaded');

module.exports = router;
