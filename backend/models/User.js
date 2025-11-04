const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: { type: String, select: false },
  role: { type: String, enum: ['Admin', 'Employee'], default: 'Employee' },
  profilePhoto: { type: String, default: null }, // URL or path to profile photo
}, {
  timestamps: true
});

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  console.log('🔒 Hashing password for user:', this.email);
  this.password = await bcrypt.hash(this.password, 10);
  console.log('✅ Password hashed successfully');
  next();
});

UserSchema.methods.comparePassword = async function (candidate) {
  console.log('🔍 Comparing passwords...');
  const result = await bcrypt.compare(candidate, this.password);
  console.log('🔍 Comparison result:', result);
  return result;
};

module.exports = mongoose.model('User', UserSchema);
