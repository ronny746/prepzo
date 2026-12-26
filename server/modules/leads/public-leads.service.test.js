const test = require('node:test');
const assert = require('node:assert/strict');
const Lead = require('./leads.model');
const Institute = require('../institutes/institutes.model');
const { enquirySchema, saveEnquiry, limitByAddress } = require('./public-leads.service');

const options = { abortEarly: false, allowUnknown: true, stripUnknown: true };
const valid = { source: 'free-trial', studentName: 'Asha', phone: '+91 98765 43210', email: 'asha@example.com', inquiryFor: 'NEET 2026' };

/** Replace the database calls; returns the leads that were written. */
function fakeDatabase(t, { repeat = null } = {}) {
  const written = [];
  t.mock.method(Institute, 'findOne', () => ({ sort: () => ({ select: () => ({ lean: async () => ({ _id: 'i1' }) }) }) }));
  t.mock.method(Lead, 'exists', async () => repeat);
  t.mock.method(Lead, 'create', async (lead) => written.push(lead));
  return written;
}

test('an enquiry keeps only the fields a visitor may set', () => {
  const { error, value } = enquirySchema.validate({ ...valid, status: 'Converted', assignedTo: 'x', instituteId: 'y' }, options);
  assert.equal(error, undefined);
  assert.deepEqual(Object.keys(value).sort(), Object.keys(valid).sort());
});

test('bad phone, email, source and missing name are refused; an 8 digit Kuwait number is fine', () => {
  const fails = (change) => assert.ok(enquirySchema.validate({ ...valid, ...change }, options).error, JSON.stringify(change));
  fails({ phone: '12345' });
  fails({ phone: 'call me 9876543210' });
  fails({ phone: { $gt: '' } });
  fails({ email: 'asha' });
  fails({ source: 'other' });
  fails({ studentName: '   ' });
  assert.ok(enquirySchema.validate(undefined, options).error, 'no body');
  assert.equal(enquirySchema.validate({ ...valid, phone: '5123 4567' }, options).error, undefined);
});

test('an enquiry becomes an unassigned lead of the institute', async (t) => {
  const written = fakeDatabase(t);
  assert.equal(await saveEnquiry(valid), true);
  assert.equal(written.length, 1);
  assert.equal(written[0].instituteId, 'i1');
  assert.equal(written[0].mobileNumber, valid.phone);
  assert.equal(written[0].source, 'free-trial');
  assert.equal(written[0].assignedTo, undefined);
});

test('a repeated enquiry and a bot entry write nothing', async (t) => {
  const written = fakeDatabase(t, { repeat: { _id: 'l1' } });
  assert.equal(await saveEnquiry(valid), false);
  assert.equal(await saveEnquiry({ ...valid, refCode2: 'http://spam' }), false);
  assert.equal(written.length, 0);
});

test('the limit counts each visitor apart, even behind the same Cloudflare machine, and ends with the window', () => {
  let time = 0;
  const limit = limitByAddress({ max: 2, windowMs: 1000, now: () => time });
  const call = (ip) => {
    let status = 200;
    const res = { status: (code) => { status = code; return res; }, json: () => res };
    limit({ headers: { 'cf-connecting-ip': ip, 'x-forwarded-for': `${ip}, 172.68.0.1` } }, res, () => {});
    return status;
  };
  assert.deepEqual([call('1.1.1.1'), call('1.1.1.1'), call('1.1.1.1')], [200, 200, 429]);
  assert.equal(call('2.2.2.2'), 200);
  time = 1001;
  assert.equal(call('1.1.1.1'), 200);
});
