const test = require('node:test');
const assert = require('node:assert/strict');
const { classKeyFor, contentKeyFor, REVISION_CLASSES, REVISION_SUBJECTS, toRevisionClass, toRevisionSubject, revisionExamFilter, isPaidMaterialKey } = require('./revision.classes');

test('student class text maps to a revision class', () => {
  assert.equal(classKeyFor('Class 11'), 'CLASS_11');
  assert.equal(classKeyFor('11'), 'CLASS_11');
  assert.equal(classKeyFor('XI'), 'CLASS_11');
  assert.equal(classKeyFor('12th'), 'CLASS_12');
  assert.equal(classKeyFor('Class XII'), 'CLASS_12');
  assert.equal(classKeyFor('Dropper'), 'DROPPER');
  assert.equal(classKeyFor('dropper'), 'DROPPER');
  assert.equal(classKeyFor('12th pass'), 'DROPPER');
  assert.equal(classKeyFor(''), null);
  assert.equal(classKeyFor(undefined), null);
  assert.equal(classKeyFor('Class 10'), 'CLASS_10');
  assert.equal(classKeyFor('10th'), 'CLASS_10');
  assert.equal(classKeyFor('Class X'), 'CLASS_10');
  assert.equal(classKeyFor('Class IX'), null);
  assert.equal(classKeyFor('Class 9'), null);
});

test('only known class keys are stored', () => {
  assert.equal(toRevisionClass('CLASS_12'), 'CLASS_12');
  assert.equal(toRevisionClass('class_12'), null);
  assert.equal(toRevisionClass(''), null);
  assert.equal(toRevisionClass(undefined), null);
});

test('only known subject keys are stored', () => {
  assert.equal(toRevisionSubject('SCIENCE'), 'SCIENCE');
  assert.equal(toRevisionSubject('science'), null);
  assert.equal(toRevisionSubject(undefined), null);
});

test('a student sees only the revision tests of their own class', () => {
  assert.deepEqual(revisionExamFilter('inst', 'CLASS_10'), { institute: 'inst', status: 'PUBLISHED', revisionClass: 'CLASS_10' });
});

test('contentKeyFor: the nursing goal wins over the class; every other goal keeps the class rule', () => {
  for (const studentClass of ['Class 10', 'Class 12', '12th pass', '', undefined]) {
    assert.equal(contentKeyFor({ targetExam: 'NURSING', studentClass }), 'NURSING');
  }
  for (const targetExam of ['NEET', 'IIT-JEE', 'BOARDS-11-12', 'FOUNDATION-9-10', 'CUET-GOVT', '', undefined, 'nursing']) {
    for (const studentClass of ['Class 10', '11th', 'Class 12', '12th pass', 'Class 9', '', undefined]) {
      assert.equal(contentKeyFor({ targetExam, studentClass }), classKeyFor(studentClass));
    }
  }
  assert.equal(contentKeyFor(null), null);
  assert.equal(contentKeyFor(undefined), null);
});

test('nursing content can be tagged, and tests, materials and the API accept the same keys', () => {
  const Exam = require('../exams/exam.model');
  const Resource = require('../resources/resources.model');
  const { createResourceSchema } = require('../resources/resources.validation');
  for (const Model of [Exam, Resource]) {
    assert.deepEqual(Model.schema.path('revisionClass').enumValues.filter(Boolean), REVISION_CLASSES);
    assert.deepEqual(Model.schema.path('revisionSubject').enumValues.filter(Boolean), REVISION_SUBJECTS);
  }
  assert.equal(toRevisionClass('NURSING'), 'NURSING');
  assert.equal(toRevisionSubject('NURSING_FUNDAMENTALS'), 'NURSING_FUNDAMENTALS');
  const keyErrors = (body) => (createResourceSchema.validate(body, { abortEarly: false }).error?.details || [])
    .map((d) => d.path[0]).filter((k) => String(k).startsWith('revision'));
  assert.deepEqual(keyErrors({ revisionClass: 'NURSING', revisionSubject: 'PHARMACOLOGY' }), []);
  assert.deepEqual(keyErrors({ revisionClass: 'NURSE', revisionSubject: 'X' }), ['revisionClass', 'revisionSubject']);
});

test('only nursing materials need a plan', () => {
  assert.deepEqual(REVISION_CLASSES.filter(isPaidMaterialKey), ['NURSING']);
  assert.equal(isPaidMaterialKey(null), false);
});
