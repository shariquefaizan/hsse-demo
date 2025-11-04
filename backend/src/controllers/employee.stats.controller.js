/**
 * Employee Statistics Controller
 * Handles employee statistics requests (own data only)
 */

const mongoose = require('mongoose');
const Document = require('../../models/Document');

/**
 * Get employee's own statistics
 */
exports.getEmployeeStats = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.userId);
    console.log(`📊 Employee stats request from user ID: ${userId}`);

    const stats = {
      role: req.user.role,
      timestamp: new Date()
    };

    // Employee's documents by category
    const userCategoryPipeline = [
      { $match: { uploadedBy: userId } },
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

    // Employee's documents by status
    const userStatusPipeline = [
      { $match: { uploadedBy: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ];
    const userStatusCounts = await Document.aggregate(userStatusPipeline);
    const statuses = {};
    userStatusCounts.forEach(s => {
      statuses[s._id] = s.count;
    });

    // Employee's recent documents (last 10)
    const recentDocuments = await Document.find({ uploadedBy: userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('title category status createdAt uploadedBy')
      .populate('uploadedBy', 'name email');

    // Employee's pending documents count
    const pendingCount = await Document.countDocuments({ 
      uploadedBy: userId, 
      status: 'pending' 
    });

    // Monthly trend data for employee (last 6 months)
    const now = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    
    const monthlyTrendPipeline = [
      { $match: { uploadedBy: userId, createdAt: { $gte: sixMonthsAgo } } },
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
    
    // Create a map of existing data
    const dataMap = {};
    monthlyData.forEach(item => {
      const key = `${item._id.year}-${item._id.month}`;
      dataMap[key] = item.count;
    });
    
    // Generate trend data for last 6 months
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

    stats.documents = {
      total: totalDocuments,
      categories,
      statuses,
      pending: pendingCount,
      trend
    };

    stats.recentDocuments = recentDocuments;

    console.log(`✅ Employee stats sent: ${totalDocuments} documents`);
    res.json({ success: true, stats });

  } catch (err) {
    console.error('Error fetching employee stats:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch statistics',
      error: err.message 
    });
  }
};
