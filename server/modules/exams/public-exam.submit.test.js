const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const ExamQuestion = require('./exam-question.model');
const ExamSubmission = require('./exam-submission.model');
const { submitPublicExam } = require('./public-exam.controller');

const EXAM = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const opts = (n, correct) => Array.from({ length: n }, (_, i) => ({
  _id: `00000000000000000000000${i}`, text: `o${i}`, isCorrect: i === correct,
}));
const questions = [
  { _id: 'q00000000000000000000001', type: 'MCQ', marks: 4, negativeMarks: 1, options: opts(4, 1) },
  { _id: 'q00000000000000000000002', type: 'MCQ', marks: 4, negativeMarks: 1, options: opts(4, 2) },
  { _id: 'q00000000000000000000003', type: 'MCQ', marks: 4, negativeMarks: 1, options: opts(4, 0) },
  { _id: 'q00000000000000000000004', type: 'MCQ', marks: 4, negativeMarks: 1, options: opts(4, 3) },
].map((q) => ({ ...q, _id: { toString: () => q._id } }));

/** Runs submitPublicExam against stubbed models and returns the saved submission. */
const run = async (answers) => {
  const saved = { status: 'IN_PROGRESS', save: async () => {} };
  const origFind = ExamQuestion.find;
  const origById = ExamSubmission.findById;
  ExamQuestion.find = async () => questions;
  ExamSubmission.findById = async () => saved;
  try {
    const token = jwt.sign({ submissionId: 's1', examId: EXAM, public: true }, env.JWT_SECRET);
    const res = { status() { return this; }, json(body) { this.body = body; return this; } };
    await submitPublicExam({ params: { id: EXAM }, headers: { authorization: `Bearer ${token}` }, body: { answers } }, res);
    return { saved, body: res.body };
  } finally {
    ExamQuestion.find = origFind;
    ExamSubmission.findById = origById;
  }
};

test('an option picked but never "Save & Next"-ed is still graded', async () => {
  const { saved } = await run([
    { questionId: 'q00000000000000000000001', selectedOptionId: '000000000000000000000001', status: 'NOT_ANSWERED' },
    { questionId: 'q00000000000000000000002', selectedOptionId: '000000000000000000000000', status: 'NOT_ANSWERED' },
  ]);
  assert.equal(saved.totalCorrect, 1);
  assert.equal(saved.totalWrong, 1);
  assert.equal(saved.totalUnattempted, 2);
  assert.equal(saved.score, 3);
  assert.equal(saved.answers[0].status, 'ANSWERED');
  assert.equal(saved.status, 'SUBMITTED');
});

test('marked for review with nothing picked costs no marks', async () => {
  const { saved } = await run([
    { questionId: 'q00000000000000000000001', selectedOptionId: null, status: 'MARKED_FOR_REVIEW' },
    { questionId: 'q00000000000000000000003', selectedOptionId: '000000000000000000000000', status: 'MARKED_FOR_REVIEW' },
  ]);
  assert.equal(saved.score, 4);
  assert.equal(saved.totalWrong, 0);
  assert.equal(saved.answers[0].status, 'MARKED_FOR_REVIEW');
  assert.equal(saved.answers[0].marksObtained, 0);
  assert.equal(saved.answers[2].status, 'ANSWERED_AND_MARKED_FOR_REVIEW');
});
