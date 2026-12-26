/** Goal saved in users.metadata.targetExam by nursing students; also their content key. */
const NURSING = 'NURSING';

/**
 * Revision content is tagged with one key; a student sees the items for the
 * class saved on their profile (users.metadata.studentClass, free text such as
 * "Class 11", "11", "12th", "Dropper"), or the nursing items when their goal
 * is nursing (see contentKeyFor).
 */
const REVISION_CLASSES = ['CLASS_10', 'CLASS_11', 'CLASS_12', 'DROPPER', NURSING];

/** Subject tabs inside the Revision section; an item without one is shown under "Other". */
const REVISION_SUBJECTS = [
  'MATHS', 'SCIENCE', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY',
  // Nursing subjects
  'NURSING_FUNDAMENTALS', 'MEDICAL_SURGICAL', 'CHILD_HEALTH', 'COMMUNITY_HEALTH', 'OBSTETRICS_GYNAECOLOGY',
  'PHARMACOLOGY', 'MENTAL_HEALTH', 'ANATOMY_PHYSIOLOGY', 'NURSING_RESEARCH', 'NURSING_MANAGEMENT',
  'EMERGENCY_NURSING', 'NUTRITION', 'MICROBIOLOGY', 'GENERAL_KNOWLEDGE',
];

/**
 * Accept only a known class key from admin input; anything else clears the tag.
 * @param {*} value
 * @returns {string|null}
 */
const toRevisionClass = (value) => (REVISION_CLASSES.includes(value) ? value : null);

/**
 * Accept only a known subject key from admin input; anything else clears it.
 * @param {*} value
 * @returns {string|null}
 */
const toRevisionSubject = (value) => (REVISION_SUBJECTS.includes(value) ? value : null);

/**
 * Map a student's free-text class to a revision class key.
 * Dropper is checked first because droppers often write "12th pass" or "13".
 * @param {*} studentClass
 * @returns {string|null}
 */
const classKeyFor = (studentClass) => {
  const s = String(studentClass || '').toLowerCase();
  if (!s.trim()) return null;
  if (/drop|repeat|13|pass/.test(s)) return 'DROPPER';
  if (/12|xii/.test(s)) return 'CLASS_12';
  if (/11|xi/.test(s)) return 'CLASS_11';
  if (/10|\bx(th)?\b/.test(s)) return 'CLASS_10';
  return null;
};

/**
 * The one content key a student's Revision, self practice and notes access
 * use. The nursing goal wins over the class, because a nursing student may
 * also have "Class 12" saved; every other student is matched by class.
 * @param {{targetExam?: string, studentClass?: string}|null} [metadata] users.metadata
 * @returns {string|null}
 */
const contentKeyFor = (metadata) => (
  metadata?.targetExam === NURSING ? NURSING : classKeyFor(metadata?.studentClass)
);

/**
 * Mongo filter for the revision tests a student sees: only those tagged for
 * the student's own content key, free or paid.
 * @param {*} instituteId
 * @param {string} classKey from contentKeyFor
 * @returns {object}
 */
const revisionExamFilter = (instituteId, classKey) => (
  { institute: instituteId, status: 'PUBLISHED', revisionClass: classKey }
);

/**
 * Whether materials with this content key need a plan with Study Materials.
 * Nursing notes are for paid students; the school classes' notes are free.
 * @param {string|null} [revisionClass]
 * @returns {boolean}
 */
const isPaidMaterialKey = (revisionClass) => revisionClass === NURSING;

// Only the part before the colon names the chapter, as on the Revision screen.
const chapterNumber = (exam) => (
  exam.revisionOrder ?? Number(/^[^:]*?\bch(?:apter)?\.?\s*(\d+)[^:]*:/i.exec(exam.title || '')?.[1] ?? Infinity)
);

const subjectPlace = (exam) => {
  const place = REVISION_SUBJECTS.indexOf(exam.revisionSubject);
  return place === -1 ? REVISION_SUBJECTS.length : place;
};

/**
 * Put revision tests in the order of the Revision screen: by subject, then
 * chapter 1, 2, 3…; tests without a chapter number come last in their subject
 * and keep the order they were given in.
 * @param {Array<{title: string, revisionSubject?: string, revisionOrder?: number}>} exams
 * @returns {Array} a new array
 */
const inStudyOrder = (exams) => [...exams].sort((a, b) => {
  const bySubject = subjectPlace(a) - subjectPlace(b);
  if (bySubject) return bySubject;
  const [x, y] = [chapterNumber(a), chapterNumber(b)];
  return x === y ? 0 : x - y;
});

module.exports = {
  NURSING,
  REVISION_CLASSES, REVISION_SUBJECTS, toRevisionClass, toRevisionSubject, classKeyFor, contentKeyFor, revisionExamFilter,
  isPaidMaterialKey, inStudyOrder,
};
