require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGO_URI = process.env.MONGO_URI;

async function seedAdmin() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@hsse.com' });
    
    if (existingAdmin) {
      console.log('⚠️ Admin user already exists');
      console.log('Email: admin@hsse.com');
      console.log('Role:', existingAdmin.role);
      
      // Update password if needed
      existingAdmin.password = 'admin123';
      await existingAdmin.save();
      console.log('🔄 Admin password updated to: admin123');
    } else {
      // Create new admin
      const admin = new User({
        name: 'System Administrator',
        email: 'admin@hsse.com',
        password: 'admin123',
        role: 'Admin',
      });
      
      await admin.save();
      console.log('✅ Admin user created successfully!');
      console.log('\n📧 Email: admin@hsse.com');
      console.log('🔑 Password: admin123');
      console.log('👤 Role: Admin\n');
    }

    // List all users
    const users = await User.find({}).select('-password');
    console.log('\n📋 All Users:');
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.name} (${user.email}) - ${user.role}`);
    });

    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
}

seedAdmin();
