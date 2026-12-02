const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeTestSchedule } = require('./test-schedule');
const { updateCourseSchema } = require('./courses.validation');

const SUBJECTS = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

test('rows are trimmed, sorted by date and bad rows dropped', () => {
  const out = normalizeTestSchedule({
    title: '  Prepzo NEET Test Series 2027 ',
    subjects: SUBJECTS,
    rows: [
      { date: '2026-12-13', testType: 'Minor-2', syllabus: ['Laws of motion', 'Atom', 'Plant Kingdom', 'Animal tissue'] },
      { date: '2026-12-10', testType: ' Minor-1 ', kind: 'minor', syllabus: ['Kinematics', 'Mole concept', 'Living world', 'Animal Kingdom'] },
      { date: 'not a date', testType: 'Broken' },
      { date: '2026-12-20', testType: '' },
    ],
  });
  assert.equal(out.title, 'Prepzo NEET Test Series 2027');
  assert.deepEqual(out.rows.map((r) => r.testType), ['Minor-1', 'Minor-2']);
  assert.equal(out.rows[0].kind, 'MINOR');
  assert.equal(out.rows[0].syllabus.length, 4);
});

test('a single syllabus cell is kept for full-syllabus rows and unknown kinds fall back to MINOR', () => {
  const out = normalizeTestSchedule({
    subjects: SUBJECTS,
    rows: [
      { date: '2027-03-06', testType: 'FST-1', kind: 'FULL', syllabus: 'Full Syllabus of NEET' },
      { date: '2027-03-13', testType: 'Full Physics Test', kind: 'weird', syllabus: ['Full Physics Test'] },
    ],
  });
  assert.deepEqual(out.rows[0].syllabus, ['Full Syllabus of NEET']);
  assert.equal(out.rows[0].kind, 'FULL');
  assert.equal(out.rows[1].kind, 'MINOR');
});

test('an empty schedule (or null) removes the planner', () => {
  assert.equal(normalizeTestSchedule(null), null);
  assert.equal(normalizeTestSchedule({ subjects: SUBJECTS, rows: [] }), null);
});

test('subjects and cells are capped so one row cannot grow without bound', () => {
  const out = normalizeTestSchedule({
    subjects: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
    rows: [{ date: '2027-01-03', testType: 'Minor-4', syllabus: ['x'.repeat(1000), 'y', 'z'] }],
  });
  assert.equal(out.subjects.length, 6);
  assert.equal(out.rows[0].syllabus[0].length, 400);
});

test('course update validation accepts a schedule and rejects a bad kind', () => {
  const ok = updateCourseSchema.validate({ testSchedule: { subjects: SUBJECTS, rows: [{ date: '2026-12-10', testType: 'Minor-1', kind: 'MINOR', syllabus: ['a', 'b', 'c', 'd'] }] } });
  assert.equal(ok.error, undefined);
  assert.equal(updateCourseSchema.validate({ testSchedule: null }).error, undefined);
  const bad = updateCourseSchema.validate({ testSchedule: { rows: [{ date: '2026-12-10', testType: 'X', kind: 'PARTY' }] } });
  assert.ok(bad.error);
});
