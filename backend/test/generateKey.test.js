const assert = require('node:assert/strict');
const { test } = require('node:test');
const { generateSubmissionId } = require('../utils/generateKey');

test('generates a Rajput record ID using the village prefix and generated digits', () => {
  assert.match(generateSubmissionId('Datoda'), /^RAJ-DAT\d{3}-\d{4}$/);
  assert.match(generateSubmissionId('Asrawad Khurd'), /^RAJ-ASR\d{3}-\d{4}$/);
});

test('uses a safe fallback village code when the village name is unavailable', () => {
  assert.match(generateSubmissionId(''), /^RAJ-XXX\d{3}-\d{4}$/);
});
