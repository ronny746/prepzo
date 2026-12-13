const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema({
  instituteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institute', required: true },
  isBankMaterial: { type: Boolean, default: true }, // Part of Material Bank
  courseIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }], // Assigned courses from bank
  unlockedBatches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Batch' }], // Batches where teacher/admin unlocked this material
  batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' }, // Legacy, for backward compatibility
  batchIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Batch' }], // Empty array means Global/All Batches
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  uploaderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String },
  type: { type: String, enum: ['NOTES', 'PAST_PAPER', 'VIDEO', 'SYLLABUS', 'FOLDER'], required: true },
  fileUrl: { type: String, required: function() { return this.type !== 'FOLDER'; } },
  folderPath: { type: String, default: '/' },
  isActive: { type: Boolean, default: true },
  // Revision section of one class (CLASS_10 / CLASS_11 / CLASS_12 / DROPPER); null = normal material.
  revisionClass: { type: String, enum: ['CLASS_10', 'CLASS_11', 'CLASS_12', 'DROPPER', null], default: null },
  // Subject tab inside the Revision section.
  revisionSubject: { type: String, enum: ['MATHS', 'SCIENCE', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY', null], default: null }
}, { timestamps: true });

module.exports = mongoose.model('Resource', resourceSchema);
