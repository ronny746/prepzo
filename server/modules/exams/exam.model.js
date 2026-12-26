const mongoose = require('mongoose');
const { REVISION_CLASSES, REVISION_SUBJECTS } = require('../revision/revision.classes');

const examSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Exam title is required'],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  institute: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institute',
    required: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  // Optional provenance for papers imported from external question-bank portals.
  // The pair is used for idempotent imports and is never shown to students.
  sourceSystem: {
    type: String,
    trim: true,
  },
  sourcePaperId: {
    type: String,
    trim: true,
  },
  assignedBatches: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Batch',
  }],
  examType: {
    type: String,
    enum: ['INTERNAL', 'PUBLIC'],
    default: 'INTERNAL'
  },
  // Controls access to an individual course test. Legacy exams remain paid
  // (enrollment-gated) so existing access rules are not weakened by default.
  accessMode: {
    type: String,
    enum: ['FREE', 'PAID'],
    default: 'PAID'
  },
  // Set when this item belongs to the Revision section of one class
  // (see REVISION_CLASSES); null for normal content.
  revisionClass: {
    type: String,
    enum: [...REVISION_CLASSES, null],
    default: null
  },
  // Subject tab inside the Revision section.
  revisionSubject: {
    type: String,
    enum: [...REVISION_SUBJECTS, null],
    default: null
  },
  // Place inside the subject: the unit heading, the chapter name and its position.
  // Notes and tests with the same position are shown together as one chapter.
  revisionSection: { type: String, default: '' },
  revisionChapter: { type: String, default: '' },
  revisionOrder: { type: Number, default: null },
  accessPrice: {
    type: Number,
    min: 0,
    default: 0
  },
  settings: {
    startTime: {
      type: Date,
      required: true,
    },
    endTime: {
      type: Date,
      required: true,
    },
    durationMinutes: {
      type: Number,
      required: true,
    },
    passingMarks: {
      type: Number,
      default: 0,
    },
    showResultsAfterSubmit: {
      type: Boolean,
      default: true,
    },
  },
  security: {
    requireFullScreen: {
      type: Boolean,
      default: true,
    },
    disableCopyPaste: {
      type: Boolean,
      default: true,
    },
    maxTabSwitchesAllowed: {
      type: Number,
      default: 3,
    },
    enableProctoring: {
      type: Boolean,
      default: false,
    },
    proctoringIntervalSeconds: {
      type: Number,
      default: 5, // snapshot every 5 seconds
    }
  },
  status: {
    type: String,
    enum: ['DRAFT', 'PUBLISHED', 'COMPLETED', 'ARCHIVED'],
    default: 'DRAFT',
  },
  totalMarks: {
    type: Number,
    default: 0,
  },
  totalQuestions: {
    type: Number,
    default: 0,
  },
  sourceSystem: { type: String, trim: true, index: true },
  sourcePaperId: { type: String, trim: true, index: true },
}, { timestamps: true });

examSchema.index({ institute: 1, sourceSystem: 1, sourcePaperId: 1 }, { sparse: true });

// Check if exam is active right now
examSchema.virtual('isActive').get(function () {
  const now = new Date();
  return this.status === 'PUBLISHED' && now >= this.settings.startTime && now <= this.settings.endTime;
});

// Calculate status string for frontend
examSchema.virtual('scheduleStatus').get(function () {
  const now = new Date();
  if (this.status === 'DRAFT') return 'Draft';
  if (now < this.settings.startTime) return 'Upcoming';
  if (now > this.settings.endTime) return 'Ended';
  return 'Active';
});

examSchema.set('toJSON', { virtuals: true });
examSchema.set('toObject', { virtuals: true });

module.exports = mongoose.models.OnlineExam || mongoose.model('OnlineExam', examSchema);
