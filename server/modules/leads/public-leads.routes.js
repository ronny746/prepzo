const express = require('express');
const validate = require('../../middlewares/validate.middleware');
const { HOUR, enquirySchema, saveEnquiry, limitByAddress } = require('./public-leads.service');

const router = express.Router();

// No sign-in: visitors send this from the free trial and one-on-one pages. Families and schools
// share one address, so the limit is loose enough for them and still stops a flood.
router.post('/', limitByAddress({ max: 20, windowMs: HOUR }), validate(enquirySchema), async (req, res, next) => {
  try {
    await saveEnquiry(req.body);
    // Same answer for new, repeated and bot entries, so the reply reveals nothing.
    res.status(201).json({ success: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
