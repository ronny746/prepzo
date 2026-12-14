const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateAnalysisData } = require('./exam.controller');

const question = (id, extra = {}) => {
  const q = {
    _id: id, type: 'MCQ', marks: 4, negativeMarks: 1, difficulty: 'Easy',
    subjectName: 'Science', topicName: 'Acids', questionText: id,
    options: [{ _id: `${id}-right`, text: 'a', isCorrect: true }, { _id: `${id}-wrong`, text: 'b', isCorrect: false }],
    ...extra,
  };
  return { ...q, toObject: () => ({ ...q }) };
};
const pick = (id, option) => ({ questionId: id, selectedOptionId: `${id}-${option}`, status: 'ANSWERED' });

test('accuracy is out of answered questions, not all questions', () => {
  const questions = ['q1', 'q2', 'q3', 'q4', 'q5'].map((id) => question(id));
  const r = calculateAnalysisData({ answers: [pick('q1', 'right'), pick('q2', 'right')] }, questions);
  assert.equal(r.topicStats.Acids.accuracy, 100);
  assert.equal(r.topicStats.Acids.status, 'Strong');
  assert.equal(r.difficultyStats.Easy.accuracy, 100);
  assert.equal(r.nestedStats.Science.Acids.Easy.accuracy, 100);
  assert.equal(r.score, 8);
});

test('a wrong answer lowers accuracy', () => {
  const r = calculateAnalysisData({ answers: [pick('q1', 'right'), pick('q2', 'wrong'), pick('q3', 'wrong')] }, ['q1', 'q2', 'q3'].map((id) => question(id)));
  assert.equal(r.topicStats.Acids.accuracy, 33);
  assert.equal(r.topicStats.Acids.status, 'Weak');
});

test('an untouched or only marked-for-review topic is not weak', () => {
  const questions = [question('q1'), question('q2', { topicName: 'Metals' })];
  const r = calculateAnalysisData({ answers: [pick('q1', 'right'), { questionId: 'q2', status: 'MARKED_FOR_REVIEW' }] }, questions);
  assert.equal(r.topicStats.Metals.status, 'NotAttempted');
  assert.equal(r.topicStats.Metals.wrong, 0);
  assert.equal(r.detailedQuestions[1].attempted, false);
});

test('questions with only text names carry the same subject and topic as the stats', () => {
  const r = calculateAnalysisData({ answers: [] }, [question('q1')]);
  assert.equal(r.detailedQuestions[0].subject.name, 'Science');
  assert.equal(r.detailedQuestions[0].topic.name, 'Acids');
});
