/**
 * Folders of the student's Study page that are built from the course, not
 * uploaded to a batch: nursing notes (kept as Revision items) and the tests of
 * every bought course.
 */
const Resource = require('./resources.model');
const BatchModel = require('../batches/batches.model');
const CourseModel = require('../courses/courses.model');
const { NURSING, inStudyOrder } = require('../revision/revision.classes');

/** Folder of each nursing subject; notes and tests of a subject share it. */
const SUBJECT_FOLDERS = {
  NURSING_FUNDAMENTALS: 'Fundamentals of Nursing',
  MEDICAL_SURGICAL: 'Medical Surgical Nursing',
  CHILD_HEALTH: 'Child Health Nursing',
  COMMUNITY_HEALTH: 'Community Health Nursing',
  OBSTETRICS_GYNAECOLOGY: 'Obstetrics & Gynaecology',
  PHARMACOLOGY: 'Pharmacology',
  MENTAL_HEALTH: 'Mental Health Nursing',
  ANATOMY_PHYSIOLOGY: 'Anatomy & Physiology',
  NURSING_RESEARCH: 'Research & Statistics',
  NURSING_MANAGEMENT: 'Nursing Management',
  EMERGENCY_NURSING: 'Emergency & Critical Care',
  NUTRITION: 'Nutrition & Biochemistry',
  MICROBIOLOGY: 'Microbiology & Pathology',
  GENERAL_KNOWLEDGE: 'GK & Aptitude',
};
const OTHER_FOLDER = 'Previous Papers & Quick Revision';

// A slash inside a unit name ("Urinary / Renal System") would split the path.
const folderName = (name) => String(name).replace(/\s*\/\s*/g, ' & ').trim();

/**
 * Folder of a nursing note or test: its subject, then its unit when it has one.
 * @param {{revisionSubject?: string|null, revisionSection?: string}} item
 * @returns {string} for example "/Medical Surgical Nursing/Cardiovascular System/"
 */
const nursingFolder = (item) => {
  const subject = SUBJECT_FOLDERS[item.revisionSubject] || OTHER_FOLDER;
  const unit = folderName(item.revisionSection || '');
  return unit ? `/${subject}/${unit}/` : `/${subject}/`;
};

/**
 * Folder of a normal course test, read from its title. Chapter tests are split
 * by subject when the subject is known.
 * @param {string} title
 * @param {string} [subject] for example "Physics"
 * @returns {string}
 */
const testFolder = (title, subject) => {
  const t = String(title || '').toLowerCase();
  if (/chapter/.test(t)) return subject ? `/Chapter Tests/${folderName(subject)}/` : '/Chapter Tests/';
  if (/part test|\bpt\d/.test(t)) return '/Part Tests/';
  if (/mock|full/.test(t)) return '/Full Mock Tests/';
  return '/Tests/';
};

/**
 * Subject of each test whose questions all belong to one subject. A test does
 * not store its own subject, so it is read from the questions; tests with
 * mixed or missing subjects are left out.
 * @param {Array<*>} examIds
 * @returns {Promise<Map<string, string>>} exam id -> subject name
 */
const subjectsOf = async (examIds) => {
  if (examIds.length === 0) return new Map();
  const ExamQuestion = require('../exams/exam-question.model');
  const { QuestionCategory } = require('../exams/category.model');
  const groups = await ExamQuestion.aggregate([
    { $match: { exam: { $in: examIds } } },
    { $group: { _id: { exam: '$exam', subject: '$subject', name: '$subjectName' } } },
  ]);
  const categories = await QuestionCategory.find({ _id: { $in: groups.map((g) => g._id.subject).filter(Boolean) } }).select('name').lean();
  const nameOf = new Map(categories.map((c) => [String(c._id), c.name]));
  const names = new Map();
  for (const { _id } of groups) {
    const key = String(_id.exam);
    if (!names.has(key)) names.set(key, new Set());
    names.get(key).add(nameOf.get(String(_id.subject)) || _id.name || '');
  }
  return new Map([...names].filter(([, set]) => set.size === 1 && !set.has('')).map(([id, set]) => [id, [...set][0]]));
};

/** Folder records for every folder in the given paths, parents first. */
const folderRecords = (paths, batchIds) => {
  const seen = new Map();
  for (const path of paths) {
    let parent = '/';
    for (const title of path.split('/').filter(Boolean)) {
      const id = `folder:${parent}${title}`;
      if (!seen.has(id)) seen.set(id, { _id: id, title, type: 'FOLDER', folderPath: parent, batchIds });
      parent += `${title}/`;
    }
  }
  return [...seen.values()];
};

/**
 * Nursing notes in study order, with their folders, for students whose bought
 * nursing course includes study material. Empty for everyone else.
 * @param {*} instituteId
 * @param {Array<{_id: *, courseId?: *}>} batches the student's own batches
 * @returns {Promise<object[]>} plain resources placed in the nursing batches
 */
const nursingNotesFor = async (instituteId, batches) => {
  const courseIds = batches.map((b) => b.courseId).filter(Boolean);
  if (courseIds.length === 0) return [];
  const courses = await CourseModel.find({ _id: { $in: courseIds }, targetExam: NURSING, 'access.studyMaterials': true }).select('_id').lean();
  const nursing = new Set(courses.map((c) => String(c._id)));
  const batchIds = batches.filter((b) => nursing.has(String(b.courseId))).map((b) => String(b._id));
  if (batchIds.length === 0) return [];
  const notes = await Resource.find({
    instituteId, revisionClass: NURSING, isActive: { $ne: false }, type: { $ne: 'FOLDER' },
  }).sort({ createdAt: -1 }).lean();
  const placed = inStudyOrder(notes).map((note) => ({ ...note, folderPath: nursingFolder(note), batchId: null, batchIds }));
  return [...folderRecords(placed.map((n) => n.folderPath), batchIds), ...placed];
};

/**
 * Tests of the student's bought courses, each with the folder it is shown in
 * and the batches it belongs to. A course without a test plan gives only its
 * free tests, the same rule as opening a test (checkExamAccess).
 * @param {{userId: string, instituteId: *}} reqUser
 * @returns {Promise<object[]>}
 */
const getStudyTests = async (reqUser) => {
  const Exam = require('../exams/exam.model');
  const ExamSubmission = require('../exams/exam-submission.model');
  const batches = await BatchModel.find({ students: reqUser.userId }).select('courseId').populate('courseId', 'targetExam access').lean();
  if (batches.length === 0) return [];

  const open = (exam, batch) => exam.accessMode === 'FREE' || Boolean(batch.courseId?.access?.testSeries);
  const nursingBatches = batches.filter((b) => b.courseId?.targetExam === NURSING);
  const fields = 'title settings security status totalQuestions totalMarks examType accessMode revisionSubject revisionSection revisionOrder assignedBatches';
  const [assigned, nursing, submissions] = await Promise.all([
    Exam.find({ institute: reqUser.instituteId, status: 'PUBLISHED', revisionClass: { $ne: NURSING }, assignedBatches: { $in: batches.map((b) => b._id) } })
      .select(fields).sort({ 'settings.startTime': 1, createdAt: 1 }).lean(),
    nursingBatches.length
      ? Exam.find({ institute: reqUser.instituteId, status: 'PUBLISHED', revisionClass: NURSING }).select(fields).sort({ createdAt: -1 }).lean()
      : [],
    ExamSubmission.find({ student: reqUser.userId }).select('exam status score').lean(),
  ]);

  const subjectOf = await subjectsOf(assigned.filter((e) => /chapter/i.test(e.title)).map((e) => e._id));
  const submissionOf = new Map(submissions.map((s) => [String(s.exam), s]));
  const row = (exam, own, folderPath) => {
    const { assignedBatches, ...rest } = exam;
    const sub = submissionOf.get(String(exam._id));
    return {
      ...rest,
      folderPath,
      batchIds: own.filter((b) => open(exam, b)).map((b) => String(b._id)),
      submissionStatus: sub ? sub.status : 'NOT_STARTED',
      score: sub ? sub.score : null,
    };
  };
  return [
    ...assigned.map((exam) => {
      const ids = new Set((exam.assignedBatches || []).map(String));
      return row(exam, batches.filter((b) => ids.has(String(b._id))), testFolder(exam.title, subjectOf.get(String(exam._id))));
    }),
    ...inStudyOrder(nursing).map((exam) => row(exam, nursingBatches, nursingFolder(exam))),
  ].filter((exam) => exam.batchIds.length > 0);
};

module.exports = { SUBJECT_FOLDERS, nursingFolder, testFolder, folderRecords, nursingNotesFor, getStudyTests };
