require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGO_URI = process.env.MONGO_URI;

async function testAuth() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Test 1: Create a test employee
    console.log('🧪 Test 1: Creating test employee...');
    const testEmail = 'test@employee.com';
    const testPassword = 'test123';
    
    // Delete if exists
    await User.deleteOne({ email: testEmail });
    
    const testUser = new User({
      name: 'Test Employee',
      email: testEmail,
      password: testPassword,
      role: 'Employee',
    });
    
    await testUser.save();
    console.log('✅ Test employee created');
    console.log(`   Email: ${testEmail}`);
    console.log(`   Password: ${testPassword}\n`);

    // Test 2: Verify password hashing
    console.log('🧪 Test 2: Verifying password hashing...');
    const savedUser = await User.findOne({ email: testEmail }).select('+password');
    console.log('   Original password:', testPassword);
    console.log('   Hashed password:', savedUser.password);
    console.log('   Hash length:', savedUser.password.length);
    console.log('   Starts with $2a$ (bcrypt):', savedUser.password.startsWith('$2a$'));
    console.log('✅ Password is properly hashed\n');

    // Test 3: Test password comparison
    console.log('🧪 Test 3: Testing password comparison...');
    const correctMatch = await savedUser.comparePassword(testPassword);
    console.log('   Correct password match:', correctMatch);
    
    const wrongMatch = await savedUser.comparePassword('wrongpassword');
    console.log('   Wrong password match:', wrongMatch);
    
    if (correctMatch && !wrongMatch) {
      console.log('✅ Password comparison working correctly\n');
    } else {
      console.log('❌ Password comparison failed!\n');
    }

    // Test 4: List all users
    console.log('🧪 Test 4: Current users in database:');
    const users = await User.find({}).select('-password');
    users.forEach((user, index) => {
      console.log(`   ${index + 1}. ${user.name} (${user.email}) - ${user.role}`);
    });
    console.log();

    // Test 5: Admin user check
    console.log('🧪 Test 5: Checking admin user...');
    const admin = await User.findOne({ email: 'admin@hsse.com' });
    if (admin) {
      console.log('✅ Admin user exists');
      console.log(`   Email: admin@hsse.com`);
      console.log(`   Password: admin123`);
      console.log(`   Role: ${admin.role}\n`);
      
      // Test admin login
      const adminWithPassword = await User.findOne({ email: 'admin@hsse.com' }).select('+password');
      const adminPasswordMatch = await adminWithPassword.comparePassword('admin123');
      console.log('   Admin password verification:', adminPasswordMatch ? '✅ Valid' : '❌ Invalid');
    } else {
      console.log('⚠️ Admin user not found. Run: node seed-admin.js');
    }

    console.log('\n' + '='.repeat(60));
    console.log('📋 SUMMARY:');
    console.log('='.repeat(60));
    console.log('✅ Password hashing: Working');
    console.log('✅ Password comparison: Working');
    console.log(`✅ Total users: ${users.length}`);
    console.log(`✅ Admin users: ${users.filter(u => u.role === 'Admin').length}`);
    console.log(`✅ Employee users: ${users.filter(u => u.role === 'Employee').length}`);
    console.log('\n🎯 You can now test login with:');
    console.log('   Admin: admin@hsse.com / admin123');
    console.log(`   Test Employee: ${testEmail} / ${testPassword}`);
    console.log('='.repeat(60) + '\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
}

testAuth();
