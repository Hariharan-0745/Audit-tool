const mongoose = require('mongoose');

const auditRequestSchema = new mongoose.Schema({
  title: { type: String, required: true },
  item: { type: String, required: true },
  vendor_name: { type: String },
  vendor_gstin: { type: String },
  amount: { type: Number },
  status: { type: String, enum: ['PENDING_REVIEW', 'VERIFIED', 'REJECTED'], default: 'PENDING_REVIEW' },
  assigned_to: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  purchase_data: { type: mongoose.Schema.Types.Mixed },
  invoice_number: { type: String },
  admin_notes: { type: String },
  vendor_response: { type: String },
  reviewed_at: { type: Date },
  reviewed_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('AuditRequest', auditRequestSchema);
