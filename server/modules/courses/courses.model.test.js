const test = require('node:test');
const assert = require('node:assert/strict');
const Course = require('./courses.model');

test('a new course passes validation and gets its slug from the name', async () => {
  const course = new Course({ instituteId: '6acc5c6f6779d32cfcb15441', name: 'Nursing Officer (NORCET) Course' });
  await course.validate();
  assert.equal(course.slug, 'nursing-officer-norcet-course');
  course.name = 'Nursing 2027';
  await course.validate();
  assert.equal(course.slug, 'nursing-2027');
});
