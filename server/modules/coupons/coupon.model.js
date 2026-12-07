const mongoose = require('mongoose');

// A discount code students can type at checkout. Codes are stored upper-case
// and matched case-insensitively.
const couponSchema = new mongoose.Schema({
  instituteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institute', required: true },
  code: { type: String, required: true, trim: true, uppercase: true },
  description: { type: String, trim: true, default: '' },
  discountType: { type: String, enum: ['PERCENT', 'FLAT'], required: true },
  value: { type: Number, required: true, min: 0 },
  isActive: { type: Boolean, default: true },
  // Empty = every course.
  courseIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  // null = unlimited.
  maxUses: { type: Number, default: null },
  usedCount: { type: Number, default: 0 },
  expiresAt: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

couponSchema.index({ instituteId: 1, code: 1 }, { unique: true });

module.exports = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);
