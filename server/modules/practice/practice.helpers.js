const mongoose = require('mongoose');
const { coerceAnswerInput, isAttempted, gradeAnswer, findStudentAnswer } = require('../exams/answer-grading');

/** Statuses that mean the student committed an answer (not just viewed/marked). */
const COMMITTED_STATUSES = ['ANSWERED', 'ANSWERED_AND_MARKED_FOR_REVIEW'];

/**
 * Per-session answer tallies, computed from stored answers so old sessions
 * (which never stored counts) work too. Zero-safe for empty/missing arrays.
 * @param {{answers?: Array, questions?: Array, totalQuestions?: number}} session
 * @returns {{correctCount: number, wrongCount: number, attemptedCount: number, totalQuestions: number}}
 */
const computeAnswerCounts = (session) => {
  const answers = (session && session.answers) || [];
  let correctCount = 0;
  let wrongCount = 0;
  answers.forEach((a) => {
    if (!isAttempted(a)) return;
    if (a.isCorrect) correctCount += 1;
    else wrongCount += 1;
  });
  const totalQuestions = Number(session?.totalQuestions) || (session?.questions || []).length || 0;
  return { correctCount, wrongCount, attemptedCount: correctCount + wrongCount, totalQuestions };
};

/**
 * Grade one stored answer against its snapshot question and write the result
 * (isCorrect) onto it. Returns the score delta (0 when unattempted or ungradable
 * so an un-keyed integer question never costs negative marks).
 * @param {object} ans mongoose subdoc or plain answer
 * @param {object|undefined} question snapshot question
 * @returns {number}
 */
const gradeStoredAnswer = (ans, question) => {
  if (!question) return 0;
  const { attempted, isCorrect, gradable } = gradeAnswer(question, ans);
  ans.isCorrect = attempted && isCorrect;
  if (!attempted || !gradable) return 0;
  // ?? not ||: a question set to 0 negative marks must not cost a mark.
  return isCorrect ? (question.marks ?? 4) : -(question.negativeMarks ?? 1);
};

const numberOr = (value, fallback) => (value === undefined || value === null || Number.isNaN(Number(value)) ? fallback : Number(value));

const withImage = (text, url) => {
  const html = typeof text === 'string' ? text : '';
  const src = typeof url === 'string' ? url.trim() : '';
  return src && !html.includes(src) ? `${html}<p><img src="${src.replace(/"/g, '&quot;')}" alt="Question figure" /></p>` : html;
};

// Saving an answer keeps only ObjectId option ids (anything else is taken for a
// typed answer), so options a teacher wrote by hand must get one here or every
// pick would be marked wrong.
const optionId = (opt) => (opt._id && mongoose.Types.ObjectId.isValid(String(opt._id))
  ? String(opt._id)
  : String(new mongoose.Types.ObjectId()));

/**
 * Snapshot of a bank or exam question as stored in a practice session. The
 * session has no picture fields, so pictures go into the HTML.
 * @param {object} question
 * @param {number} idx position, used when the source has no id
 * @returns {object}
 */
const toPracticeQuestion = (question, idx) => ({
  questionId: question._id ? String(question._id) : `q_${idx}`,
  questionText: withImage(question.questionText, question.questionImageUrl),
  type: question.type || 'MCQ',
  difficulty: question.difficulty || 'Medium',
  subjectName: question.subject?.name || question.subjectName || 'General',
  topicName: question.topic?.name || question.topicName || 'General',
  marks: numberOr(question.marks, 4) || 4,
  negativeMarks: numberOr(question.negativeMarks, 1),
  options: (question.options || []).map((opt) => ({
    _id: optionId(opt),
    text: withImage(opt.text, opt.imageUrl),
    isCorrect: Boolean(opt.isCorrect),
  })),
  correctAnswerText: question.correctAnswerText || '',
  explanation: question.explanation || '',
});

/** Practice checks each answer at once, so a question needs one clear key. */
const isPractisable = (q) => {
  if (['SUBJECTIVE', 'MULTIPLE_CORRECT', 'PARAGRAPH'].includes(q.type)) return false;
  if ((q.options || []).length > 0) return q.options.filter((o) => o.isCorrect).length === 1;
  return Boolean(String(q.correctAnswerText || '').trim());
};

/**
 * Choose the questions of a self-practice session.
 * Questions already answered correctly in earlier practice are left out until
 * every one has been done; then the set starts again.
 * @param {object} p
 * @param {Array} p.questions questions of the source exam
 * @param {Array|null} p.answers the student's submitted answers; when given,
 *   only wrong and skipped questions are used, wrong ones first
 * @param {Set<string>} p.solvedIds question ids answered correctly before
 * @param {number} p.limit
 * @param {() => number} [p.random]
 * @returns {Array}
 */
const pickPracticeQuestions = ({ questions, answers = null, solvedIds = new Set(), limit, random = Math.random }) => {
  let pool = questions.filter(isPractisable).map((q) => ({ q, rank: 0, r: random() }));
  if (answers) {
    pool = pool.flatMap((item) => {
      const verdict = gradeAnswer(item.q, findStudentAnswer(answers, item.q._id));
      if (verdict.attempted && verdict.isCorrect) return [];
      return [{ ...item, rank: verdict.attempted ? 0 : 1 }];
    });
  }
  const unsolved = pool.filter(({ q }) => !solvedIds.has(String(q._id)));
  if (unsolved.length > 0) pool = unsolved;
  return pool.sort((a, b) => a.rank - b.rank || a.r - b.r).slice(0, limit).map(({ q }) => q);
};

module.exports = { toPracticeQuestion, isPractisable, pickPracticeQuestions, COMMITTED_STATUSES, coerceAnswerInput, computeAnswerCounts, gradeStoredAnswer };
