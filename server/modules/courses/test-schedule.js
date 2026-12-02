/**
 * Course test-series planner ("test schedule"): one row per test with its date,
 * type and per-subject syllabus. Admins edit it from the course page; students
 * see it on the web course page and in the app.
 */

const KINDS = ['MINOR', 'MAJOR', 'FULL', 'SUBJECT'];
const MAX_ROWS = 200;
const MAX_SUBJECTS = 6;

const clean = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/**
 * Trim and bound an admin-submitted schedule, drop rows without a valid date or
 * test name, and sort rows by date so every client shows them in order.
 * Returns null when nothing usable is left, which removes the planner.
 * @param {object|null|undefined} input
 * @returns {{title: string, subtitle: string, subjects: string[], rows: object[]}|null}
 */
function normalizeTestSchedule(input) {
  if (!input || typeof input !== 'object') return null;
  const subjects = (Array.isArray(input.subjects) ? input.subjects : [])
    .map((s) => clean(s, 40))
    .filter(Boolean)
    .slice(0, MAX_SUBJECTS);

  const rows = (Array.isArray(input.rows) ? input.rows : [])
    .map((row) => {
      const date = row && row.date ? new Date(row.date) : null;
      const testType = clean(row?.testType, 60);
      if (!date || Number.isNaN(date.getTime()) || !testType) return null;
      const kind = KINDS.includes(String(row.kind).toUpperCase()) ? String(row.kind).toUpperCase() : 'MINOR';
      // One syllabus cell per subject column; a single cell means "same for all"
      // (e.g. "Full Syllabus of NEET") and is shown merged across the row.
      const raw = Array.isArray(row.syllabus) ? row.syllabus : [row.syllabus];
      const syllabus = raw.map((s) => clean(s, 400)).slice(0, Math.max(1, subjects.length));
      return { date, testType, kind, syllabus };
    })
    .filter(Boolean)
    .sort((a, b) => a.date - b.date)
    .slice(0, MAX_ROWS);

  if (rows.length === 0) return null;
  return { title: clean(input.title, 120), subtitle: clean(input.subtitle, 160), subjects, rows };
}

module.exports = { normalizeTestSchedule, TEST_SCHEDULE_KINDS: KINDS, MAX_ROWS, MAX_SUBJECTS };
