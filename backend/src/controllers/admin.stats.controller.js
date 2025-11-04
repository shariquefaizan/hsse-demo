/**
 * Admin Statistics Controller
 * Handles admin statistics requests
 */

const Document = require('../../models/Document');
const User = require('../../models/User');

/**
 * Get system-wide statistics (Admin only)
 */
exports.getAdminStats = async (req, res) => {
  try {
    console.log(`📊 Admin stats request from user ID: ${req.user.userId}`);

    const stats = {
      role: 'Admin',
      timestamp: new Date()
    };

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
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    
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

    stats.users = {
      total: totalUsers,
      roles
    };

    stats.recentDocuments = recentDocuments;

    console.log(`✅ Admin stats sent: ${totalDocuments} documents, ${totalUsers} users`);
    res.json({ success: true, stats });

  } catch (err) {
    console.error('Error fetching admin stats:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch statistics',
      error: err.message 
    });
  }
};
