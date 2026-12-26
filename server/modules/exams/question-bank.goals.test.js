const test = require('node:test');
const assert = require('node:assert/strict');
const QuestionBank = require('./question-bank.model');
const { getQuestionsByHierarchy } = require('./question-bank.controller');
const { getFilters, generateSession } = require('../practice/practice.controller');
const { createRemedialSessions } = require('../prepzo-portal/remedial.service');
const PracticeSession = require('../practice/practice-session.model');
const User = require('../users/users.model');
const { QuestionCategory } = require('./category.model');

const INSTITUTE = '64b0000000000000000000aa';
const NURSING = 'Nursing';
const OTHER = { $ne: 'Nursing' };
const res = () => ({ status(c) { this.code = c; return this; }, json(body) { this.body = body; return this; } });

/** Class filter of every bank query made while running `fn`; banks answer with `rows`. */
const goalsOf = async (t, { nursing, rows = [] }, fn) => {
  const goals = [];
  t.mock.method(QuestionBank, 'aggregate', async (pipeline) => { goals.push(pipeline[0].$match.className); return rows; });
  t.mock.method(User, 'countDocuments', async (q) => ('metadata.targetExam' in q && !nursing ? 0 : 1));
  t.mock.method(QuestionCategory, 'find', () => ({ select: () => ({ lean: async () => [] }) }));
  await fn();
  t.mock.restoreAll();
  return goals;
};
const body = { sessionType: 'DPP', topic: 'Biology', subject: 'Biology', difficulty: 'Easy', numberOfQuestions: 5 };
const user = { userId: '64b0000000000000000000cc', instituteId: INSTITUTE, role: 'student' };

test('every practice pick, the last fallback too, stays inside the student goal', async (t) => {
  const run = (nursing) => goalsOf(t, { nursing }, () => generateSession({ user, body }, res()));
  assert.deepEqual(await run(false), [OTHER, OTHER, OTHER, OTHER]);
  assert.deepEqual(await run(true), [NURSING, NURSING, NURSING, NURSING]);
});

test('practice subjects are the student goal\'s own; staff see all', async (t) => {
  const run = (nursing, role) => goalsOf(t, { nursing }, () => getFilters({ user: { ...user, role } }, res()));
  assert.deepEqual(await run(false, 'student'), [OTHER]);
  assert.deepEqual(await run(true, 'student'), [NURSING]);
  assert.deepEqual(await run(false, 'admin'), [undefined]);
});

test('nursing banks only when every recipient is a known nursing student', async (t) => {
  t.mock.method(User, 'countDocuments', async () => 1);
  assert.deepEqual(await QuestionBank.forStudents(['a', 'a']), { className: NURSING });
  assert.deepEqual(await QuestionBank.forStudents(['a', 'b']), { className: OTHER });
  t.mock.method(User, 'countDocuments', async () => 0);
  assert.deepEqual(await QuestionBank.forStudents([]), { className: OTHER });
});

test('remedial questions stay inside the student goal', async (t) => {
  t.mock.method(PracticeSession, 'find', () => ({ select: () => ({ lean: async () => [] }) }));
  const goals = await goalsOf(t, { nursing: false }, () => createRemedialSessions({
    instituteId: INSTITUTE, studentId: user.userId, examId: 'e1', topicScores: [{ subjectName: 'Biology', topicName: 'Cell', percentage: 0 }], thresholds: undefined,
  }));
  assert.deepEqual(goals, [OTHER]);
});

test('a name search looks outside nursing first; a chosen folder is not limited', async (t) => {
  const admin = { ...user, role: 'admin' };
  const run = (query, rows) => goalsOf(t, { nursing: false, rows }, () => getQuestionsByHierarchy({ user: admin, query }, res()));
  assert.deepEqual(await run({ topicName: 'Shock' }, []), [OTHER, NURSING, OTHER]);
  assert.deepEqual(await run({ topicName: 'Cell' }, [{ _id: 1 }]), [OTHER]);
  assert.deepEqual(await run({ subject: '64b0000000000000000000bb' }, [{ _id: 1 }]), [undefined]);
});
