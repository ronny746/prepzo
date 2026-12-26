const test = require('node:test');
const assert = require('node:assert/strict');
const Exam = require('../exams/exam.model');
const ExamSubmission = require('../exams/exam-submission.model');
const User = require('../users/users.model');
const Batch = require('../batches/batches.model');
const { _findPracticeSources } = require('./practice.controller');

const FREE = '64b000000000000000000001';
const PAID = '64b000000000000000000002';

/** Titles a student may practise, with the database calls replaced by the given state. */
const sourcesFor = async (t, { metadata, testSeries = false, submitted = [] }) => {
  const exams = [
    new Exam({ _id: FREE, title: 'free', accessMode: 'FREE' }),
    new Exam({ _id: PAID, title: 'paid', accessMode: 'PAID' }),
  ];
  const query = (rows) => ({ select: () => ({ sort: async () => rows }) });
  let revisionFilter = null;
  t.mock.method(User, 'findById', () => ({ select: async () => ({ metadata }) }));
  t.mock.method(ExamSubmission, 'find', async () => submitted.map((exam) => ({ exam })));
  t.mock.method(Batch, 'find', () => ({ populate: async () => [{ courseId: { access: { testSeries } } }] }));
  t.mock.method(Exam, 'find', (filter) => {
    if (!filter.revisionClass) return query(exams.filter((e) => submitted.includes(e.id)));
    revisionFilter = filter;
    return query(exams);
  });
  const sources = await _findPracticeSources({ userId: 'u1', instituteId: 'i1' });
  return { titles: sources.map((s) => s.exam.title).sort(), revisionClass: revisionFilter?.revisionClass };
};

test('self practice hides paid revision tests from a student without a test plan', async (t) => {
  const r = await sourcesFor(t, { metadata: { targetExam: 'NURSING', studentClass: 'Class 12' } });
  assert.deepEqual(r, { titles: ['free'], revisionClass: 'NURSING' });
});

test('self practice shows paid revision tests with a test plan, or once submitted', async (t) => {
  const metadata = { targetExam: 'NEET', studentClass: 'Class 12' };
  assert.deepEqual(await sourcesFor(t, { metadata, testSeries: true }), { titles: ['free', 'paid'], revisionClass: 'CLASS_12' });
  t.mock.restoreAll();
  assert.deepEqual((await sourcesFor(t, { metadata, submitted: [PAID] })).titles, ['free', 'paid']);
});
