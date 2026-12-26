const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../users/users.model');
const Exam = require('../exams/exam.model');
const ExamSubmission = require('../exams/exam-submission.model');
const Resource = require('../resources/resources.model');
const Batch = require('../batches/batches.model');
const { getMyRevision } = require('./revision.controller');

const materialsFor = async (t, metadata, access) => {
  const items = [{ _id: 'p', type: 'NOTES', fileUrl: 'https://s3/p.pdf' }, { _id: 'v', type: 'VIDEO', fileUrl: 'https://s3/v.mp4' }];
  t.mock.method(User, 'findById', () => ({ select: async () => ({ metadata }) }));
  t.mock.method(Exam, 'find', () => ({ select: () => ({ sort: async () => [] }) }));
  t.mock.method(ExamSubmission, 'find', () => ({ select: async () => [] }));
  t.mock.method(Resource, 'find', () => ({ select: () => ({ sort: async () => items.map((d) => ({ toObject: () => ({ ...d }) })) }) }));
  t.mock.method(Batch, 'find', () => ({ populate: async () => [{ courseId: { access } }] }));
  let body;
  const res = { status() { return this; }, json(b) { body = b; } };
  await getMyRevision({ user: { userId: 'u1', instituteId: '6acc5c6f6779d32cfcb15441' } }, res);
  return body.data.materials.map((m) => [m.fileUrl, m.locked]);
};

test('nursing notes are listed as locked without a plan, and no storage URL is sent', async (t) => {
  assert.deepEqual(await materialsFor(t, { targetExam: 'NURSING' }, { studyMaterials: false }), [['/api/v1/resources/stream/p', true], ['', true]]);
});

test('nursing notes open with a plan; school notes are never locked', async (t) => {
  const open = [['/api/v1/resources/stream/p', false], ['https://s3/v.mp4', false]];
  assert.deepEqual(await materialsFor(t, { targetExam: 'NURSING' }, { studyMaterials: true }), open);
  assert.deepEqual(await materialsFor(t, { studentClass: 'Class 10' }, { studyMaterials: false }), open);
});
