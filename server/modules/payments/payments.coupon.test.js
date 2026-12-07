const test = require('node:test');
const assert = require('node:assert/strict');
const Coupon = require('../coupons/coupon.model');
const CourseModel = require('../courses/courses.model');
const UserModel = require('../users/users.model');
const { FeeRecord, PaymentTransaction } = require('../fees-payments/fees-payments.model');
const razorpayService = require('./razorpay.service');
const BatchModel = require('../batches/batches.model');
const payments = require('./payments.service');

const COURSE_ID = '6650aa11bb22cc33dd440010';
const STUDENT_ID = '6650aa11bb22cc33dd440001';
const course = { _id: COURSE_ID, instituteId: '6650aa11bb22cc33dd440009', name: 'Shakti', fee: 999, isActive: true, isPublished: true };
const user = { _id: STUDENT_ID, firstName: 'Rohit', lastName: 'Rana', phone: '9999999999', email: 'r@example.com' };

function setup(t, couponDoc) {
  t.mock.method(CourseModel, 'findById', async () => course);
  t.mock.method(UserModel, 'findById', async () => user);
  t.mock.method(FeeRecord, 'findOne', async () => null);
  t.mock.method(FeeRecord, 'exists', async () => null);
  t.mock.method(BatchModel, 'exists', async () => null);
  t.mock.method(Coupon, 'findOne', async () => couponDoc);
  t.mock.method(Coupon, 'updateOne', async () => ({ modifiedCount: 1 }));
}

test('a 100% coupon enrols the student without creating a Razorpay order', async (t) => {
  setup(t, { _id: 'c100', code: 'PREPZO100', discountType: 'PERCENT', value: 100, isActive: true, courseIds: [], maxUses: null, usedCount: 0 });
  const created = [];
  t.mock.method(PaymentTransaction, 'create', async (doc) => { created.push(doc); return { ...doc, save: async () => {} }; });
  const order = t.mock.method(razorpayService, 'createOrder', async () => { throw new Error('should not be called'); });
  const fulfilled = t.mock.method(payments, 'fulfillCourseEnrollment', async () => {});
  const res = await payments.initiateRazorpayOrder({ userId: STUDENT_ID, role: 'student' }, COURSE_ID, 'prepzo100');
  assert.equal(res.free, true);
  assert.equal(res.enrolled, true);
  assert.equal(order.mock.callCount(), 0);
  assert.equal(fulfilled.mock.callCount(), 1);
  assert.equal(created[0].amountPaid, 0);
  assert.equal(created[0].discountAmount, 999);
  assert.equal(created[0].paymentMethod, 'COUPON');
  assert.equal(created[0].status, 'SUCCESS');
});

test('a 50% coupon creates a Razorpay order for half the fee', async (t) => {
  setup(t, { _id: 'c50', code: 'PREPZO50', discountType: 'PERCENT', value: 50, isActive: true, courseIds: [], maxUses: null, usedCount: 0 });
  let orderAmount = null;
  t.mock.method(razorpayService, 'createOrder', async ({ amount }) => { orderAmount = amount; return { id: 'order_1', amount: amount * 100, currency: 'INR' }; });
  t.mock.method(PaymentTransaction.prototype, 'save', async function save() { return this; });
  const res = await payments.initiateRazorpayOrder({ userId: STUDENT_ID, role: 'student' }, COURSE_ID, 'PREPZO50');
  assert.equal(orderAmount, 499.5);
  assert.equal(res.discount, 499.5);
  assert.equal(res.couponCode, 'PREPZO50');
});

test('a wrong code stops checkout with a clear message', async (t) => {
  setup(t, null);
  await assert.rejects(payments.initiateRazorpayOrder({ userId: STUDENT_ID, role: 'student' }, COURSE_ID, 'NOPE'), /not valid/);
});
