const { normalizeMobile } = require('../utils/phone');

function normalizeIndianMobile(value) {
  const parsed = normalizeMobile(value, 'IN');
  if (!parsed.valid || parsed.country !== 'IN' || !/^[6-9]\d{9}$/.test(parsed.nationalNumber)) return null;
  return parsed;
}

function normalizeDateOfBirth(value) {
  const raw = String(value || '').trim();
  let year;
  let month;
  let day;
  let match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:T.*)?$/);
  if (match) {
    [, year, month, day] = match;
  } else {
    match = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (!match) return null;
    [, day, month, year] = match;
  }

  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  const normalized = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  if (normalized > new Date().toISOString().slice(0, 10)) return null;
  return normalized;
}

function mobileLookupPattern(nationalNumber) {
  const spacedDigits = nationalNumber.split('').join('\\D*');
  return new RegExp(`^(?:\\D*(?:0091|91|0)\\D*)?${spacedDigits}\\D*$`);
}

module.exports = { normalizeIndianMobile, normalizeDateOfBirth, mobileLookupPattern };
