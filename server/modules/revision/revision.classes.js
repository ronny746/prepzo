/**
 * Revision content is tagged with one class key; a student sees the items for
 * the class saved on their profile (users.metadata.studentClass, free text
 * such as "Class 11", "11", "12th", "Dropper").
 */
const REVISION_CLASSES = ['CLASS_10', 'CLASS_11', 'CLASS_12', 'DROPPER'];

/** Subject tabs inside the Revision section; an item without one is shown under "Other". */
const REVISION_SUBJECTS = ['MATHS', 'SCIENCE', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY'];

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
 * Mongo filter for the revision tests a student sees: only those tagged for
 * the student's own class, free or paid.
 * @param {*} instituteId
 * @param {string} classKey from classKeyFor
 * @returns {object}
 */
const revisionExamFilter = (instituteId, classKey) => (
  { institute: instituteId, status: 'PUBLISHED', revisionClass: classKey }
);

module.exports = {
  REVISION_CLASSES, REVISION_SUBJECTS, toRevisionClass, toRevisionSubject, classKeyFor, revisionExamFilter,
};
