const mongoose = require('mongoose');
require('../users/users.model');
require('../institutes/institutes.model');

const practiceSessionSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  institute: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institute',
    required: true,
  },
  sessionType: {
    type: String,
    enum: ['DPP', 'PRACTICE'],
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  linkedExamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exam',
  },
  parentSessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PracticeSession',
  },
  assignedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  isTeacherAssigned: {
    type: Boolean,
    default: false,
  },
  // Started by the student on their own (POST /practice/self), from sourceExam:
  // a revision chapter of their class or a test they have submitted.
  selfPractice: {
    type: Boolean,
    default: false,
  },
  sourceExam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'OnlineExam',
  },
  filters: {
    subject: String,
    chapter: String,
    topic: String,
    topics: [String],
    difficulty: String,
  },
  status: {
    type: String,
    enum: ['IN_PROGRESS', 'COMPLETED'],
    default: 'IN_PROGRESS',
  },
  // Rather than just saving ObjectIds and risk original questions being deleted/changed,
  // we embed the question data for a stable snapshot, just like ExamSubmission does.
  questions: [{
    questionId: String, // original ID
    questionText: String,
    type: { type: String }, // e.g., 'MCQ'
    difficulty: String,
    subjectName: String,
    topicName: String,
    marks: Number,
    negativeMarks: Number,
    options: [{
      _id: String, // option ID
      text: String,
      isCorrect: Boolean,
    }],
    correctAnswerText: String,
    explanation: String,
  }],
  answers: [{
    questionId: String,
    selectedOptionId: String,
    selectedOptionIds: [String],
    numericAnswer: String,
    // Typed integer/numerical answer for questions that have no options.
    subjectiveAnswerText: String,
    status: {
      type: String, // 'NOT_ANSWERED', 'ANSWERED', 'MARKED_FOR_REVIEW'
      default: 'NOT_ANSWERED',
    },
    isCorrect: Boolean,
    timeSpentSeconds: {
      type: Number,
      default: 0
    }
  }],
  score: {
    type: Number,
    default: 0,
  },
  totalMarks: {
    type: Number,
    default: 0,
  },
  totalQuestions: {
    type: Number,
    default: 0,
  },
  completedAt: Date,
  totalTimeSpentSeconds: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

module.exports = mongoose.models.PracticeSession || mongoose.model('PracticeSession', practiceSessionSchema);
