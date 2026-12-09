/**
 * Revision content is tagged with one class key; a student sees the items for
 * the class saved on their profile (users.metadata.studentClass, free text
 * such as "Class 11", "11", "12th", "Dropper").
 */
const REVISION_CLASSES = ['CLASS_11', 'CLASS_12', 'DROPPER'];

/**
 * Accept only a known class key from admin input; anything else clears the tag.
 * @param {*} value
 * @returns {string|null}
 */
const toRevisionClass = (value) => (REVISION_CLASSES.includes(value) ? value : null);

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
  return null;
};

/**
 * Mongo filter for the revision tests a student sees: every FREE revision test,
 * plus PAID ones tagged for the student's class.
 * @param {*} instituteId
 * @param {string|null} classKey from classKeyFor
 * @returns {object}
 */
const revisionExamFilter = (instituteId, classKey) => {
  const or = [{ accessMode: 'FREE' }];
  if (classKey) or.push({ revisionClass: classKey });
  return { institute: instituteId, status: 'PUBLISHED', revisionClass: { $in: REVISION_CLASSES }, $or: or };
};

module.exports = { REVISION_CLASSES, toRevisionClass, classKeyFor, revisionExamFilter };
