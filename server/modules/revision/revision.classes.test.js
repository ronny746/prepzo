const test = require('node:test');
const assert = require('node:assert/strict');
const { classKeyFor, toRevisionClass } = require('./revision.classes');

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
  assert.equal(classKeyFor('Class 10'), null);
});

test('only known class keys are stored', () => {
  assert.equal(toRevisionClass('CLASS_12'), 'CLASS_12');
  assert.equal(toRevisionClass('class_12'), null);
  assert.equal(toRevisionClass(''), null);
  assert.equal(toRevisionClass(undefined), null);
});
