const test = require('node:test');
const assert = require('node:assert/strict');
const { computeAnswerCounts, gradeStoredAnswer, coerceAnswerInput } = require('./practice.helpers');

const intQuestion = { questionId: 'q1', options: [], correctAnswerText: '42', marks: 4, negativeMarks: 1 };
const mcq = { questionId: 'q2', options: [{ _id: 'a', isCorrect: true }, { _id: 'b' }], marks: 4, negativeMarks: 1 };

test('integer answer in subjectiveAnswerText is graded correct', () => {
  const ans = coerceAnswerInput({ selectedOptionId: null, subjectiveAnswerText: '42.0' });
  assert.equal(gradeStoredAnswer(ans, intQuestion), 4);
  assert.equal(ans.isCorrect, true);
});

test('legacy builds sending the typed number in selectedOptionId are graded', () => {
  const ans = coerceAnswerInput({ selectedOptionId: '7' });
  assert.equal(ans.subjectiveAnswerText, '7');
  assert.equal(gradeStoredAnswer(ans, intQuestion), -1);
  assert.equal(ans.isCorrect, false);
});

test('MCQ grading is unchanged and unattempted scores 0', () => {
  assert.equal(gradeStoredAnswer({ selectedOptionId: 'a' }, mcq), 4);
  assert.equal(gradeStoredAnswer({ selectedOptionId: 'b' }, mcq), -1);
  assert.equal(gradeStoredAnswer({}, mcq), 0);
});

test('computeAnswerCounts tallies correct, wrong, attempted and is 0-safe', () => {
  const counts = computeAnswerCounts({
    questions: [{}, {}, {}, {}],
    answers: [
      { selectedOptionId: 'a', isCorrect: true },
      { subjectiveAnswerText: '9', isCorrect: false },
      { subjectiveAnswerText: '5', isCorrect: true },
      { status: 'NOT_ANSWERED', timeSpentSeconds: 3 },
    ],
  });
  assert.deepEqual(counts, { correctCount: 2, wrongCount: 1, attemptedCount: 3, totalQuestions: 4 });
  assert.deepEqual(computeAnswerCounts({}), { correctCount: 0, wrongCount: 0, attemptedCount: 0, totalQuestions: 0 });
  assert.equal(computeAnswerCounts({ totalQuestions: 10, answers: [] }).totalQuestions, 10);
});

const { pickPracticeQuestions, toPracticeQuestion, gradeStoredAnswer: gradeStored } = require('./practice.helpers');

const bankMcq = (id, extra = {}) => ({
  _id: id, type: 'MCQ', questionText: id,
  options: [{ _id: `${id}r`, isCorrect: true }, { _id: `${id}w`, isCorrect: false }], ...extra,
});
const idsOf = (list) => list.map((q) => q._id);

test('practising mistakes gives wrong questions first, then skipped, never right ones', () => {
  const questions = ['a', 'b', 'c'].map((id) => bankMcq(id));
  const answers = [{ questionId: 'a', selectedOptionId: 'ar' }, { questionId: 'c', selectedOptionId: 'cw' }];
  assert.deepEqual(idsOf(pickPracticeQuestions({ questions, answers, limit: 10 })), ['c', 'b']);
});

test('solved questions are skipped until all are solved', () => {
  const questions = ['a', 'b'].map((id) => bankMcq(id));
  assert.deepEqual(idsOf(pickPracticeQuestions({ questions, solvedIds: new Set(['a']), limit: 10 })), ['b']);
  assert.equal(pickPracticeQuestions({ questions, solvedIds: new Set(['a', 'b']), limit: 10 }).length, 2);
});

test('questions that cannot be checked at once are left out', () => {
  const questions = [bankMcq('a'), { _id: 'n', type: 'NUMERICAL', correctAnswerText: '' }, bankMcq('m', { type: 'MULTIPLE_CORRECT' }), { _id: 'k', type: 'NUMERICAL', correctAnswerText: '4' }];
  assert.deepEqual(idsOf(pickPracticeQuestions({ questions, limit: 10 })).sort(), ['a', 'k']);
});

test('a snapshot keeps the picture and zero negative marks', () => {
  const snap = toPracticeQuestion(bankMcq('a', { questionImageUrl: 'https://x/y.png', marks: 1, negativeMarks: 0 }), 0);
  assert.match(snap.questionText, /y\.png/);
  assert.equal(gradeStored({ selectedOptionId: 'aw' }, snap), -0);
});

test('hand-written options get ids that a saved answer keeps and grades', () => {
  const { coerceAnswerInput: coerce } = require('../exams/answer-grading');
  const snap = toPracticeQuestion({ type: 'MCQ', questionText: 'x', options: [{ text: 'a', isCorrect: true }, { _id: 'opt_0_1', text: 'b' }] }, 0);
  const saved = coerce({ selectedOptionId: snap.options[0]._id });
  assert.equal(gradeStored(saved, snap), 4);
  assert.equal(gradeStored(coerce({ selectedOptionId: snap.options[1]._id }), snap), -1);
});
