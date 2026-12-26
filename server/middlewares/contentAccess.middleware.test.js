const test = require('node:test');
const assert = require('node:assert/strict');
const BatchModel = require('../modules/batches/batches.model');
const { getStudentAccess, checkResourceAccess } = require('./contentAccess.middleware');

const mockBatches = (batches) => {
  BatchModel.find = () => ({ populate: async () => batches });
};

test('getStudentAccess ORs each feature across enrolled batches', async () => {
  mockBatches([
    { courseId: { access: { liveClasses: true, dpps: false } } },
    { courseId: { access: { dpps: true, testSeries: false } } },
    { courseId: null },
  ]);
  assert.deepEqual(await getStudentAccess('u1'), {
    liveClasses: true, studyMaterials: false, dpps: true, testSeries: false,
  });
});

test('getStudentAccess is all false with no batches', async () => {
  mockBatches([]);
  assert.deepEqual(await getStudentAccess('u1'), {
    liveClasses: false, studyMaterials: false, dpps: false, testSeries: false,
  });
});

test('own-class revision notes need no plan; everything else still does', async (t) => {
  const Resource = require('../modules/resources/resources.model');
  const UserModel = require('../modules/users/users.model');
  mockBatches([]);
  let resource;
  t.mock.method(Resource, 'findOne', () => ({ select: async () => resource }));
  t.mock.method(UserModel, 'findById', () => ({ select: async () => ({ metadata: { studentClass: 'Class 10' } }) }));
  const allowed = async () => {
    let passed = false;
    const res = { status(c) { this.code = c; return this; }, json() { return this; } };
    await checkResourceAccess({ user: { userId: 'u1', role: 'student', instituteId: 'i1' }, params: { id: 'r1' } }, res, () => { passed = true; });
    return passed;
  };
  resource = { revisionClass: 'CLASS_10' };
  assert.equal(await allowed(), true);
  resource = { revisionClass: 'CLASS_11' };
  assert.equal(await allowed(), false);
  resource = { revisionClass: 'CLASS_10', isActive: false };
  assert.equal(await allowed(), false);
  resource = { revisionClass: null };
  assert.equal(await allowed(), false);
  resource = null;
  assert.equal(await allowed(), false);
});

test('nursing notes open only with a Study Materials plan, and only for the nursing goal', async (t) => {
  const Resource = require('../modules/resources/resources.model');
  const UserModel = require('../modules/users/users.model');
  const { isOwnRevisionMaterial } = require('../modules/resources/resources.service');
  const user = { userId: 'u1', role: 'student', instituteId: 'i1' };
  const resource = { revisionClass: 'NURSING' };
  let metadata = { targetExam: 'NURSING' };
  t.mock.method(Resource, 'findOne', () => ({ select: async () => resource }));
  t.mock.method(UserModel, 'findById', () => ({ select: async () => ({ metadata }) }));
  const status = async () => {
    const res = { code: 200, status(c) { this.code = c; return this; }, json() { return this; } };
    await checkResourceAccess({ user, params: { id: 'r1' } }, res, () => {});
    return res.code;
  };
  mockBatches([{ courseId: { access: { testSeries: true, studyMaterials: false } } }]);
  assert.equal(await status(), 403);
  assert.equal(await isOwnRevisionMaterial(user, resource), false);
  mockBatches([{ courseId: { access: { studyMaterials: true } } }]);
  assert.equal(await status(), 200);
  assert.equal(await isOwnRevisionMaterial(user, resource), true);
  metadata = { targetExam: 'NEET', studentClass: 'Class 12' };
  assert.equal(await isOwnRevisionMaterial(user, resource), false);
});
