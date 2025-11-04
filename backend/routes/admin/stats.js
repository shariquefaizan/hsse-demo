/**
 * Admin Routes - Statistics
 * All routes protected by adminOnly middleware
 * Returns system-wide statistics
 */

const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../../middleware/auth');
const { adminOnly } = require('../../middleware/roles');
const adminStatsController = require('../../src/controllers/admin.stats.controller');

// All routes require authentication + admin role
router.use(authMiddleware, adminOnly);

// GET /api/admin/stats - Get full system statistics
router.get('/', adminStatsController.getAdminStats);

console.log('✅ Admin stats routes loaded');

module.exports = router;
