const test = require('node:test');
const assert = require('node:assert/strict');
const { buildStudentExamFilter } = require('./exam.controller');

test('student with Test Series sees batch exams and free public exams', () => {
  const f = buildStudentExamFilter('inst', ['b1'], true);
  assert.equal(f.status, 'PUBLISHED');
  assert.equal(f.revisionClass, null);
  assert.deepEqual(f.$or, [{ assignedBatches: { $in: ['b1'] } }, { examType: 'PUBLIC', accessMode: 'FREE' }]);
});

test('student without Test Series sees only free public exams', () => {
  const f = buildStudentExamFilter('inst', ['b1'], false);
  assert.deepEqual(f.$or, [{ examType: 'PUBLIC', accessMode: 'FREE' }]);
});
