const test = require('node:test');
const assert = require('node:assert/strict');
const Resource = require('./resources.model');
const BatchModel = require('../batches/batches.model');
const CourseModel = require('../courses/courses.model');
const Exam = require('../exams/exam.model');
const ExamSubmission = require('../exams/exam-submission.model');
const ExamQuestion = require('../exams/exam-question.model');
const { QuestionCategory } = require('../exams/category.model');
const { REVISION_SUBJECTS } = require('../revision/revision.classes');
const { SUBJECT_FOLDERS, nursingFolder, testFolder, nursingNotesFor, getStudyTests } = require('./study-folders');

/** A query whose chained calls all end in the given rows. */
const query = (rows) => {
  const q = { select: () => q, sort: () => q, populate: () => q, lean: async () => rows };
  return q;
};

test('every nursing subject has its own folder', () => {
  const school = ['MATHS', 'SCIENCE', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY'];
  assert.deepEqual(Object.keys(SUBJECT_FOLDERS).sort(), REVISION_SUBJECTS.filter((s) => !school.includes(s)).sort());
  assert.equal(new Set(Object.values(SUBJECT_FOLDERS)).size, Object.keys(SUBJECT_FOLDERS).length);
});

test('folders follow subject and unit, and a slash in a unit does not split it', () => {
  assert.equal(nursingFolder({ revisionSubject: 'PHARMACOLOGY' }), '/Pharmacology/');
  assert.equal(nursingFolder({ revisionSubject: 'MEDICAL_SURGICAL', revisionSection: 'Urinary / Renal System' }), '/Medical Surgical Nursing/Urinary & Renal System/');
  assert.equal(testFolder('Josh Chapter Test · Amines'), '/Chapter Tests/');
  assert.equal(testFolder('Josh Chapter Test · Amines', 'Chemistry'), '/Chapter Tests/Chemistry/');
  assert.equal(testFolder('JEE Part Test 2', 'Physics'), '/Part Tests/');
  assert.equal(testFolder('NEET 2027 Warriors'), '/Tests/');
});

test('nursing notes go only to batches of a bought nursing course with study material', async (t) => {
  let courses = [];
  let courseQuery;
  t.mock.method(CourseModel, 'find', (q) => { courseQuery = q; return query(courses); });
  t.mock.method(Resource, 'find', () => query([
    { _id: 'n2', title: 'Chapter 2: B', type: 'NOTES', revisionSubject: 'PHARMACOLOGY', revisionOrder: 2, folderPath: '/Nursing/x/' },
    { _id: 'n1', title: 'Chapter 1: A', type: 'NOTES', revisionSubject: 'PHARMACOLOGY', revisionOrder: 1, folderPath: '/Nursing/x/' },
  ]));
  const batches = [{ _id: 'b1', courseId: 'c1' }, { _id: 'b2', courseId: 'c2' }];
  assert.deepEqual(await nursingNotesFor('i1', batches), []);
  assert.equal(courseQuery.targetExam, 'NURSING');
  assert.equal(courseQuery['access.studyMaterials'], true);

  courses = [{ _id: 'c2' }];
  const items = await nursingNotesFor('i1', batches);
  assert.deepEqual(items.map((i) => [i.type, i.title, i.folderPath, i.batchIds]), [
    ['FOLDER', 'Pharmacology', '/', ['b2']],
    ['NOTES', 'Chapter 1: A', '/Pharmacology/', ['b2']],
    ['NOTES', 'Chapter 2: B', '/Pharmacology/', ['b2']],
  ]);
});

test('study tests are listed per bought batch; without a test plan only free ones', async (t) => {
  let testSeries = true;
  t.mock.method(BatchModel, 'find', () => query([
    { _id: 'jee', courseId: { targetExam: 'IIT-JEE', access: { testSeries: true } } },
    { _id: 'nur', courseId: { targetExam: 'NURSING', access: { testSeries } } },
  ]));
  t.mock.method(Exam, 'find', (q) => query(q.revisionClass === 'NURSING'
    ? [{ _id: 'p', title: 'Paid', accessMode: 'PAID', revisionSubject: 'NUTRITION' }, { _id: 'f', title: 'Free', accessMode: 'FREE', revisionSubject: 'NUTRITION' }]
    : [{ _id: 'j', title: 'Josh Chapter Test · Amines', accessMode: 'PAID', assignedBatches: ['jee', 'someone-else'] }]));
  t.mock.method(ExamSubmission, 'find', () => query([{ exam: 'j', status: 'SUBMITTED', score: 9 }]));
  // Two ids of the same subject are one subject; a mixed test stays in the main folder.
  let ids = ['s1', 's2'];
  t.mock.method(ExamQuestion, 'aggregate', async () => ids.map((subject) => ({ _id: { exam: 'j', subject } })));
  t.mock.method(QuestionCategory, 'find', () => query([{ _id: 's1', name: 'Chemistry' }, { _id: 's2', name: 'Chemistry' }, { _id: 's3', name: 'Physics' }]));
  const list = async () => (await getStudyTests({ userId: 'u1', instituteId: 'i1' })).map((e) => [e._id, e.folderPath, e.batchIds, e.submissionStatus, e.score]);
  const jee = ['j', '/Chapter Tests/Chemistry/', ['jee'], 'SUBMITTED', 9];
  const free = ['f', '/Nutrition & Biochemistry/', ['nur'], 'NOT_STARTED', null];
  assert.deepEqual(await list(), [jee, ['p', '/Nutrition & Biochemistry/', ['nur'], 'NOT_STARTED', null], free]);
  testSeries = false;
  assert.deepEqual(await list(), [jee, free]);
  ids = ['s1', 's3'];
  assert.equal((await list())[0][1], '/Chapter Tests/');
  ids = ['unknown'];
  assert.equal((await list())[0][1], '/Chapter Tests/');
});
