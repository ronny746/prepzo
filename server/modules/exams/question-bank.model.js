const mongoose = require('mongoose');

const questionBankSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  bankType: {
    type: String,
    enum: ['SUBJECT_WISE', 'FULL_PAPER', 'PART_PAPER'],
    default: 'SUBJECT_WISE'
  },
  class: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'QuestionClass'
  },
  className: {
    type: String,
    trim: true
  },
  institute: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institute',
    required: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  questions: [{
    questionText: String, // Can store HTML with mathml/images
    className: String,
    subjectName: String,
    chapterName: String,
    topicName: String,
    class: { type: mongoose.Schema.Types.ObjectId, ref: 'QuestionClass' },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'QuestionCategory' },
    chapter: { type: mongoose.Schema.Types.ObjectId, ref: 'QuestionChapter' },
    topic: { type: mongoose.Schema.Types.ObjectId, ref: 'QuestionTopic' },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
    type: { type: String, enum: ['MCQ', 'TRUE_FALSE', 'SUBJECTIVE', 'INTEGER', 'NUMERICAL', 'FILL_BLANKS', 'MULTIPLE_CORRECT', 'ASSERTION_REASON', 'MATCH_THE_COLUMN', 'STATEMENT_BASED', 'PARAGRAPH'], default: 'MCQ' },
    isUnpublished: { type: Boolean, default: false },
    questionImageUrl: String,
    options: [{
      text: String, // Can store HTML with mathml/images
      imageUrl: String,
      isCorrect: { type: Boolean, default: false }
    }],
    correctAnswerText: String,
    explanation: { type: String, default: '' },
    marks: { type: Number, default: 4 },
    negativeMarks: { type: Number, default: 1 }
  }],
  totalQuestions: {
    type: Number,
    default: 0
  },
  totalMarks: {
    type: Number,
    default: 0
  },
  sourceSystem: { type: String, trim: true, index: true },
  sourcePaperId: { type: String, trim: true, index: true }
}, { timestamps: true });

/**
 * Bank filter for anything a student can receive: banks with at least one
 * published question. Put it before $unwind so imported draft banks are
 * skipped whole; the per-question check is still needed for mixed banks.
 */
questionBankSchema.statics.HAS_PUBLISHED = { questions: { $elemMatch: { isUnpublished: { $ne: true } } } };

/** Class folder of the nursing banks (`className` on the bank). */
const NURSING_BANK_CLASS = 'Nursing';

/**
 * Bank filter that keeps nursing apart from the school and entrance exams.
 * Anything that picks questions by itself needs it: names overlap ("Biology"
 * matches "Microbiology"), and nursing is by far the largest part of the bank.
 * @param {boolean} isNursing
 * @returns {object}
 */
questionBankSchema.statics.forGoal = (isNursing) => ({ className: isNursing ? NURSING_BANK_CLASS : { $ne: NURSING_BANK_CLASS } });

/**
 * forGoal() for the students who will get the questions: nursing banks only
 * when every one of them has the nursing goal.
 * @param {string[]} studentIds
 * @returns {Promise<object>}
 */
questionBankSchema.statics.forStudents = async function forStudents(studentIds) {
  const User = require('../users/users.model');
  const { NURSING } = require('../revision/revision.classes');
  const ids = [...new Set(studentIds.map(String))];
  // Counting the nursing students, so an unknown id never opens nursing.
  const nursing = await User.countDocuments({ _id: { $in: ids }, 'metadata.targetExam': NURSING });
  return this.forGoal(ids.length > 0 && nursing === ids.length);
};

// Avoid OverwriteModelError
module.exports = mongoose.models.QuestionBank || mongoose.model('QuestionBank', questionBankSchema);
