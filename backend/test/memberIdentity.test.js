const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  normalizeIndianMobile,
  normalizeDateOfBirth,
  mobileLookupPattern,
} = require('../services/memberIdentity');

test('normalizes common Indian mobile formats for member login', () => {
  for (const value of ['9876543210', '09876543210', '+91 98765-43210', '0091 9876543210']) {
    assert.equal(normalizeIndianMobile(value).e164, '+919876543210');
  }
  assert.equal(normalizeIndianMobile('+14155552671'), null);
});

test('normalizes date-only and timestamp DOB values without timezone conversion', () => {
  assert.equal(normalizeDateOfBirth('1990-2-3'), '1990-02-03');
  assert.equal(normalizeDateOfBirth('03/02/1990'), '1990-02-03');
  assert.equal(normalizeDateOfBirth('1990-02-03T00:00:00.000Z'), '1990-02-03');
  assert.equal(normalizeDateOfBirth('1990-02-30'), null);
  assert.equal(normalizeDateOfBirth('not-a-date'), null);
});

test('matches normalized mobile input against legacy stored formatting', () => {
  const pattern = mobileLookupPattern('9876543210');
  for (const value of ['9876543210', '09876543210', '+91 98765-43210', '0091 9876543210']) {
    assert.match(value, pattern);
  }
  assert.doesNotMatch('+919876543211', pattern);
});
