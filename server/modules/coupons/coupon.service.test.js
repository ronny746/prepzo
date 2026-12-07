const test = require('node:test');
const assert = require('node:assert/strict');
const Coupon = require('./coupon.model');
const { computeDiscount, evaluateCoupon, normalizeCode } = require('./coupon.service');

const COURSE = { _id: '6650aa11bb22cc33dd440010', instituteId: '6650aa11bb22cc33dd440009' };
const coupon = (over = {}) => ({ _id: 'c1', code: 'PREPZO50', discountType: 'PERCENT', value: 50, isActive: true, courseIds: [], maxUses: null, usedCount: 0, expiresAt: null, ...over });

test('codes are matched case-insensitively', () => {
  assert.equal(normalizeCode('  prepzo100 '), 'PREPZO100');
  assert.equal(normalizeCode(null), '');
});

test('percent and flat discounts never go below zero or above the price', () => {
  assert.equal(computeDiscount({ discountType: 'PERCENT', value: 50 }, 999), 499.5);
  assert.equal(computeDiscount({ discountType: 'PERCENT', value: 100 }, 999), 999);
  assert.equal(computeDiscount({ discountType: 'PERCENT', value: 150 }, 999), 999);
  assert.equal(computeDiscount({ discountType: 'FLAT', value: 2000 }, 999), 999);
  assert.equal(computeDiscount({ discountType: 'FLAT', value: 100 }, 999), 100);
});

test('a valid coupon returns the final amount', async (t) => {
  t.mock.method(Coupon, 'findOne', async () => coupon());
  const r = await evaluateCoupon({ code: 'prepzo50', course: COURSE, amount: 999 });
  assert.equal(r.discount, 499.5);
  assert.equal(r.finalAmount, 499.5);
});

test('unknown, inactive, expired, used-up and wrong-course coupons are refused', async (t) => {
  const cases = [
    [null, /not valid/],
    [coupon({ isActive: false }), /not valid/],
    [coupon({ expiresAt: new Date(Date.now() - 1000) }), /expired/],
    [coupon({ maxUses: 2, usedCount: 2 }), /fully used/],
    [coupon({ courseIds: ['6650aa11bb22cc33dd449999'] }), /does not apply/],
  ];
  for (const [doc, msg] of cases) {
    t.mock.method(Coupon, 'findOne', async () => doc);
    await assert.rejects(evaluateCoupon({ code: 'X', course: COURSE, amount: 999 }), (e) => e.statusCode === 400 && msg.test(e.message));
    t.mock.restoreAll();
  }
  await assert.rejects(evaluateCoupon({ code: ' ', course: COURSE, amount: 999 }), /Enter a coupon code/);
});
