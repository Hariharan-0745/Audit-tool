const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['USER', 'AUDITOR', 'VENDOR', 'ADMIN'], required: true },
  full_name: { type: String },
  department: { type: String }, // For Users
  companyName: { type: String }, // For Vendors
  contactNumber: { type: String }, // For Vendors
  address: { type: String }, // For Vendors
  vendorStatus: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' }, // Admin mgmt
  supplyList: [{
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      amount: Number,
      item: String,
      date: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
