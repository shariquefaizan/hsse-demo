const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const Document = require('../models/Document');
const User = require('../models/User');

// GET /api/stats - Get dashboard statistics based on user role
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userRole = req.user.role;
    const userId = req.user.userId;

    console.log(`📊 Stats request from ${userRole} user (ID: ${userId})`);

    // Common stats for all users
    const stats = {
      role: userRole,
      timestamp: new Date()
    };

    if (userRole === 'Admin') {
      // Admin gets full system statistics
      
      // Total documents by category
      const categoryPipeline = [
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ];
      const categoryCounts = await Document.aggregate(categoryPipeline);
      const categories = {
        environment: 0,
        safety: 0,
        social: 0,
        incident: 0
      };
      categoryCounts.forEach(c => {
        if (categories.hasOwnProperty(c._id)) {
          categories[c._id] = c.count;
        }
      });
      
      const totalDocuments = Object.values(categories).reduce((sum, count) => sum + count, 0);

      // Documents by status
      const statusPipeline = [
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ];
      const statusCounts = await Document.aggregate(statusPipeline);
      const statuses = {};
      statusCounts.forEach(s => {
        statuses[s._id] = s.count;
      });

      // User statistics
      const totalUsers = await User.countDocuments();
      const rolesPipeline = [
        { $group: { _id: '$role', count: { $sum: 1 } } }
      ];
      const roleCounts = await User.aggregate(rolesPipeline);
      const roles = { Admin: 0, Employee: 0 };
      roleCounts.forEach(r => {
        if (roles.hasOwnProperty(r._id)) {
          roles[r._id] = r.count;
        }
      });

      // Recent documents (last 10)
      const recentDocuments = await Document.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .select('title category status createdAt uploadedBy')
        .populate('uploadedBy', 'name email');

      // Pending approvals count
      const pendingCount = await Document.countDocuments({ status: 'pending' });

      // Monthly trend data (last 6 months)
      const now = new Date();
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5); // Last 6 months including current
      sixMonthsAgo.setDate(1); // Start from first day of the month
      
      console.log('📅 Calculating trend from:', sixMonthsAgo, 'to:', now);
      
      const monthlyTrendPipeline = [
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ];
      
      const monthlyData = await Document.aggregate(monthlyTrendPipeline);
      console.log('📊 Raw monthly data from DB:', JSON.stringify(monthlyData, null, 2));
      
      // Create a map of existing data
      const dataMap = {};
      monthlyData.forEach(item => {
        const key = `${item._id.year}-${item._id.month}`;
        dataMap[key] = item.count;
      });
      
      console.log('📊 Data map:', dataMap);
      
      // Generate trend data for last 6 months (fill missing months with 0)
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const trend = [];
      
      for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const key = `${year}-${month}`;
        
        trend.push({
          month: monthNames[month - 1],
          year: year,
          documents: dataMap[key] || 0
        });
      }
      
      console.log('📈 Final trend data:', JSON.stringify(trend, null, 2));

      stats.documents = {
        total: totalDocuments,
        categories,
        statuses,
        pending: pendingCount,
        trend
      };

      stats.users = {
        total: totalUsers,
        roles
      };

      stats.recentDocuments = recentDocuments;

    } else {
      // Employee gets their own statistics only
      
      // Their documents by category
      const userCategoryPipeline = [
        { $match: { uploadedBy: req.user.userId } },
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ];
      const userCategoryCounts = await Document.aggregate(userCategoryPipeline);
      const categories = {
        environment: 0,
        safety: 0,
        social: 0,
        incident: 0
      };
      userCategoryCounts.forEach(c => {
        if (categories.hasOwnProperty(c._id)) {
          categories[c._id] = c.count;
        }
      });
      
      const totalDocuments = Object.values(categories).reduce((sum, count) => sum + count, 0);

      // Their documents by status
      const userStatusPipeline = [
        { $match: { uploadedBy: req.user.userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ];
      const userStatusCounts = await Document.aggregate(userStatusPipeline);
      const statuses = {};
      userStatusCounts.forEach(s => {
        statuses[s._id] = s.count;
      });

      // Their recent documents (last 10)
      const recentDocuments = await Document.find({ uploadedBy: userId })
        .sort({ createdAt: -1 })
        .limit(10)
        .select('title category status createdAt uploadedBy')
        .populate('uploadedBy', 'name email');

      // Their pending documents count
      const pendingCount = await Document.countDocuments({ 
        uploadedBy: userId, 
        status: 'pending' 
      });

      // Monthly trend data for employee (last 6 months)
      const now = new Date();
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5); // Last 6 months including current
      sixMonthsAgo.setDate(1); // Start from first day of the month
      
      console.log('📅 Employee trend from:', sixMonthsAgo, 'to:', now);
      
      const monthlyTrendPipeline = [
        { $match: { uploadedBy: req.user.userId, createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ];
      
      const monthlyData = await Document.aggregate(monthlyTrendPipeline);
      console.log('📊 Employee raw monthly data:', JSON.stringify(monthlyData, null, 2));
      
      // Create a map of existing data
      const dataMap = {};
      monthlyData.forEach(item => {
        const key = `${item._id.year}-${item._id.month}`;
        dataMap[key] = item.count;
      });
      
      console.log('📊 Employee data map:', dataMap);
      
      // Generate trend data for last 6 months (fill missing months with 0)
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const trend = [];
      
      for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const key = `${year}-${month}`;
        
        trend.push({
          month: monthNames[month - 1],
          year: year,
          documents: dataMap[key] || 0
        });
      }
      
      console.log('📈 Employee final trend:', JSON.stringify(trend, null, 2));

      stats.documents = {
        total: totalDocuments,
        categories,
        statuses,
        pending: pendingCount,
        trend
      };

      stats.recentDocuments = recentDocuments;
    }

    console.log(`✅ Stats sent for ${userRole}`);
    res.json({ success: true, stats });

  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch statistics',
      error: err.message 
    });
  }
});

console.log('✅ Stats routes loaded: GET /');

module.exports = router;
