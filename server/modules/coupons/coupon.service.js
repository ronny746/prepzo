const Coupon = require('./coupon.model');

const httpError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

/** Upper-case, trimmed code; empty string when nothing usable was typed. */
const normalizeCode = (code) => String(code || '').trim().toUpperCase().slice(0, 40);

/**
 * Discount in rupees for a coupon on an amount (never more than the amount,
 * never negative, rounded to the paisa).
 * @param {{discountType: 'PERCENT'|'FLAT', value: number}} coupon
 * @param {number} amount
 */
function computeDiscount(coupon, amount) {
  const base = Math.max(0, Number(amount) || 0);
  const value = Math.max(0, Number(coupon.value) || 0);
  const raw = coupon.discountType === 'PERCENT' ? (base * Math.min(value, 100)) / 100 : value;
  return Math.round(Math.min(base, raw) * 100) / 100;
}

/**
 * Find a usable coupon for this course and price. Throws a 400 with a short,
 * student-facing message when the code cannot be used.
 * @returns {Promise<{coupon: object, discount: number, finalAmount: number}>}
 */
async function evaluateCoupon({ code, course, amount }) {
  const normalized = normalizeCode(code);
  if (!normalized) throw httpError('Enter a coupon code.');
  const coupon = await Coupon.findOne({ instituteId: course.instituteId, code: normalized });
  if (!coupon || !coupon.isActive) throw httpError('This coupon code is not valid.');
  if (coupon.expiresAt && coupon.expiresAt < new Date()) throw httpError('This coupon has expired.');
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) throw httpError('This coupon has been fully used.');
  if (coupon.courseIds?.length && !coupon.courseIds.some((id) => String(id) === String(course._id))) {
    throw httpError('This coupon does not apply to this course.');
  }
  const discount = computeDiscount(coupon, amount);
  if (discount <= 0) throw httpError('This coupon gives no discount on this course.');
  return { coupon, discount, finalAmount: Math.round((Number(amount) - discount) * 100) / 100 };
}

/** Count one successful use; the filter keeps a limited coupon from going over its limit. */
async function markCouponUsed(couponId) {
  if (!couponId) return;
  await Coupon.updateOne(
    { _id: couponId, $or: [{ maxUses: null }, { $expr: { $lt: ['$usedCount', '$maxUses'] } }] },
    { $inc: { usedCount: 1 } }
  );
}

module.exports = { normalizeCode, computeDiscount, evaluateCoupon, markCouponUsed, httpError };
