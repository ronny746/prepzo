const Joi = require('joi');
const Lead = require('./leads.model');
const Institute = require('../institutes/institutes.model');

/** The website forms that may create a lead. */
const SOURCES = ['free-trial', 'one-on-one'];

const HOUR = 60 * 60 * 1000;
const REPEAT_WINDOW = 24 * HOUR;

const text = (max) => Joi.string().trim().max(max);

/** What a visitor may send. Everything else (status, owner, institute) is dropped by the validator. */
const enquirySchema = Joi.object({
  source: Joi.string().valid(...SOURCES).required(),
  studentName: text(100).required(),
  // 8 digits covers Kuwait, 15 is the longest number any country has.
  phone: text(25).pattern(/^\+?[\d\s()-]+$/).custom((value, helpers) => {
    const digits = value.replace(/\D/g, '').length;
    return digits >= 8 && digits <= 15 ? value : helpers.error('string.pattern.base');
  }).required().messages({ 'string.pattern.base': 'phone must be a valid phone number' }),
  email: text(150).email().required(),
  parentName: text(100).allow(''),
  studentClass: text(50).allow(''),
  inquiryFor: text(100).allow(''),
  city: text(100).allow(''),
  // Hidden from people; only bots fill it in. The name means nothing, so a browser's autofill
  // or a password manager has no reason to fill it for a real visitor.
  refCode2: Joi.string().max(500).allow('')
}).required();

/**
 * Save an enquiry from a public website form as an unassigned lead.
 * Pressing the button twice, or sending the same form again within a day, keeps one lead.
 * @param {object} enquiry a body already checked by `enquirySchema`
 * @returns {Promise<boolean>} true when a new lead was written
 */
async function saveEnquiry(enquiry) {
  if (enquiry.refCode2) {
    console.warn(`Website enquiry dropped as a bot (${enquiry.source})`);
    return false;
  }

  const { source, studentName, phone: mobileNumber, email, parentName, studentClass, inquiryFor, city } = enquiry;
  const institute = await Institute.findOne({ isActive: { $ne: false } }).sort({ createdAt: 1 }).select('_id').lean();
  if (!institute) throw new Error('No active institute to receive the enquiry');

  const details = { instituteId: institute._id, source, studentName, mobileNumber, email, parentName, studentClass, inquiryFor, city };
  const repeat = await Lead.exists({ ...details, createdAt: { $gte: new Date(Date.now() - REPEAT_WINDOW) } });
  if (repeat) return false;

  await Lead.create(details);
  return true;
}

/**
 * Limit how many times one address may call a route. Counts live in memory: a restart only
 * forgets them, which is harmless here.
 * @param {{ max: number, windowMs: number, now?: () => number }} options
 */
function limitByAddress({ max, windowMs, now = Date.now }) {
  const seen = new Map();
  let nextSweep = 0;
  return (req, res, next) => {
    const time = now();
    // Not on every call: with many addresses that would slow the whole server.
    if (time >= nextSweep) {
      for (const [key, old] of seen) if (old.until <= time) seen.delete(key);
      nextSweep = time + windowMs;
    }

    // The site sits behind Cloudflare, so the last hop is a Cloudflare machine shared by many
    // visitors; Cloudflare puts the visitor's own address in this header.
    const lastHop = String(req.headers['x-forwarded-for'] || '').split(',').pop().trim();
    const address = req.headers['cf-connecting-ip'] || lastHop || req.socket?.remoteAddress || 'unknown';
    const known = seen.get(address);
    const entry = known && known.until > time ? known : { count: 0, until: time + windowMs };
    entry.count += 1;
    seen.set(address, entry);
    if (entry.count > max) {
      return res.status(429).json({ success: false, message: 'Too many enquiries. Please try again later.' });
    }
    next();
  };
}

module.exports = { SOURCES, HOUR, enquirySchema, saveEnquiry, limitByAddress };
