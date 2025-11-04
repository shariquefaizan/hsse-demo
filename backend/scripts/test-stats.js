/**
 * Test Stats APIs
 * Tests both admin and employee stats endpoints
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Document = require('../models/Document');
const User = require('../models/User');

async function testStats() {
  try {
    console.log('🔧 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Get counts
    const docCount = await Document.countDocuments();
    const userCount = await User.countDocuments();
    const adminCount = await User.countDocuments({ role: 'Admin' });
    const employeeCount = await User.countDocuments({ role: 'Employee' });

    console.log('📊 Database Stats:');
    console.log(`   Total Documents: ${docCount}`);
    console.log(`   Total Users: ${userCount}`);
    console.log(`   Admins: ${adminCount}`);
    console.log(`   Employees: ${employeeCount}\n`);

    // Get all users
    const users = await User.find().select('name email role');
    console.log('👥 Users in database:');
    users.forEach((user, index) => {
      console.log(`   ${index + 1}. ${user.name} (${user.email}) - ${user.role}`);
    });
    console.log('');

    // Get all documents
    const documents = await Document.find().populate('uploadedBy', 'name email role');
    console.log('📄 Documents in database:');
    if (documents.length === 0) {
      console.log('   ⚠️  No documents found in database!');
      console.log('   This is why dashboards are showing zero data.');
    } else {
      documents.forEach((doc, index) => {
        console.log(`   ${index + 1}. ${doc.title} - ${doc.category} (Uploaded by: ${doc.uploadedBy?.name || 'Unknown'})`);
      });
    }
    console.log('');

    // Test aggregation for categories
    console.log('🔍 Testing category aggregation...');
    const categoryPipeline = [
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ];
    const categoryCounts = await Document.aggregate(categoryPipeline);
    console.log('   Categories:', categoryCounts);

    // Test aggregation for status
    console.log('\n🔍 Testing status aggregation...');
    const statusPipeline = [
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ];
    const statusCounts = await Document.aggregate(statusPipeline);
    console.log('   Statuses:', statusCounts);

    // Test employee-specific query
    if (employees.length > 0) {
      const testEmployee = users.find(u => u.role === 'Employee');
      if (testEmployee) {
        console.log(`\n🔍 Testing employee-specific query for ${testEmployee.name}...`);
        const employeeDocs = await Document.find({ uploadedBy: testEmployee._id });
        console.log(`   Documents for ${testEmployee.name}: ${employeeDocs.length}`);
        employeeDocs.forEach(doc => {
          console.log(`      - ${doc.title}`);
        });
      }
    }

    console.log('\n============================================================');
    console.log('✅ Diagnosis complete!');
    console.log('============================================================\n');

    if (docCount === 0) {
      console.log('⚠️  ISSUE FOUND: No documents in database!');
      console.log('   This explains why dashboards show zero data.');
      console.log('\n💡 SOLUTION:');
      console.log('   1. Login to the application');
      console.log('   2. Upload some documents');
      console.log('   3. Refresh the dashboard\n');
    }

    await mongoose.connection.close();
    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testStats();
