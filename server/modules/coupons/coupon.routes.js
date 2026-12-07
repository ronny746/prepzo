const express = require('express');
const Joi = require('joi');
const Coupon = require('./coupon.model');
const { normalizeCode } = require('./coupon.service');
const authMiddleware = require('../../middlewares/auth.middleware');
const rbacMiddleware = require('../../middlewares/rbac.middleware');
const validate = require('../../middlewares/validate.middleware');
const { ROLES } = require('../../config/constants');

const router = express.Router();
const adminOnly = [authMiddleware, rbacMiddleware.requireRole([ROLES.SUPER_ADMIN, ROLES.ADMIN_OPERATIONS, ROLES.ADMIN_ACADOPS])];

const couponSchema = Joi.object({
  code: Joi.string().trim().max(40).pattern(/^[A-Za-z0-9_-]+$/).required(),
  description: Joi.string().allow('').max(200).optional(),
  discountType: Joi.string().valid('PERCENT', 'FLAT').required(),
  value: Joi.number().min(1).required(),
  isActive: Joi.boolean().optional(),
  maxUses: Joi.number().integer().min(1).allow(null).optional(),
  expiresAt: Joi.date().allow(null).optional()
}).custom((v, h) => (v.discountType === 'PERCENT' && v.value > 100 ? h.message('A percentage discount cannot be more than 100.') : v));
const toggleSchema = Joi.object({ isActive: Joi.boolean().required() });

// Admin: list coupons of this institute.
router.get('/', adminOnly, async (req, res) => {
  const data = await Coupon.find({ instituteId: req.user.instituteId }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data });
});

// Admin: create a coupon.
router.post('/', adminOnly, validate(couponSchema), async (req, res) => {
  try {
    const coupon = await Coupon.create({ ...req.body, code: normalizeCode(req.body.code), instituteId: req.user.instituteId, createdBy: req.user.userId || req.user.id });
    res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    const duplicate = err && err.code === 11000;
    res.status(duplicate ? 409 : 400).json({ success: false, message: duplicate ? 'A coupon with this code already exists.' : err.message });
  }
});

// Admin: turn a coupon on or off.
router.patch('/:id', adminOnly, validate(toggleSchema), async (req, res) => {
  const coupon = await Coupon.findOneAndUpdate({ _id: req.params.id, instituteId: req.user.instituteId }, { isActive: req.body.isActive }, { new: true });
  if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found.' });
  res.json({ success: true, data: coupon });
});

module.exports = router;
