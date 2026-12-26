const mongoose = require('mongoose');
const { REVISION_CLASSES, REVISION_SUBJECTS } = require('../revision/revision.classes');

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
  // Revision section of one class (see REVISION_CLASSES); null = normal material.
  revisionClass: { type: String, enum: [...REVISION_CLASSES, null], default: null },
  // Subject tab inside the Revision section.
  revisionSubject: { type: String, enum: [...REVISION_SUBJECTS, null], default: null }
}, { timestamps: true });

module.exports = mongoose.model('Resource', resourceSchema);
