const test = require('node:test');
const assert = require('node:assert/strict');
const QuestionBank = require('./question-bank.model');
const { getQuestionsByHierarchy } = require('./question-bank.controller');
const { getFilters } = require('../practice/practice.controller');
const { QuestionCategory } = require('./category.model');

const User = require('../users/users.model');

const INSTITUTE = '64b0000000000000000000aa';
const SUBJECT = '64b0000000000000000000bb';
const UNPUBLISHED_CHECK = { $match: { 'questions.isUnpublished': { $ne: true } } };
const res = () => ({ status() { return this; }, json(body) { this.body = body; return this; } });

/** The pipelines sent to MongoDB while running one request. */
const pipelinesOf = async (t, handler, req) => {
  const sent = [];
  t.mock.method(QuestionBank, 'aggregate', async (pipeline) => { sent.push(pipeline); return [{ _id: {}, count: 1 }]; });
  t.mock.method(User, 'countDocuments', async () => 0);
  t.mock.method(QuestionCategory, 'find', () => ({ select: () => ({ lean: async () => [] }) }));
  await handler(req, res());
  t.mock.restoreAll();
  return sent;
};
const hidesDrafts = (pipeline) => pipeline.some((stage) => JSON.stringify(stage) === JSON.stringify(UNPUBLISHED_CHECK))
  && Boolean(pipeline[0].$match.questions?.$elemMatch);

test('student practice subjects never include draft questions', async (t) => {
  const [pipeline] = await pipelinesOf(t, getFilters, { user: { instituteId: INSTITUTE, role: 'student' } });
  assert.ok(hidesDrafts(pipeline));
});

test('drafts are shown only to an admin reviewing a folder', async (t) => {
  const run = async (role, query) => hidesDrafts((await pipelinesOf(t, getQuestionsByHierarchy, { user: { instituteId: INSTITUTE, role }, query }))[0]);
  assert.equal(await run('admin', { subject: SUBJECT, includeDrafts: 'true' }), false);
  // Exam builders send no flag, so they never see drafts.
  assert.equal(await run('admin', { subject: SUBJECT }), true);
  assert.equal(await run('teacher', { subject: SUBJECT, includeDrafts: 'true' }), true);
  assert.equal(await run('student', { subject: SUBJECT, includeDrafts: 'true' }), true);
  assert.equal(await run('admin', { includeDrafts: 'true' }), true);
});
