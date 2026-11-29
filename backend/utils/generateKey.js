const { customAlphabet } = require('nanoid');
const { randomInt } = require('node:crypto');

// Unambiguous alphabet (no 0/O, 1/I) for keys people may need to type/read aloud.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const nano = customAlphabet(alphabet, 5);

function generateFamilyKey() {
  const year = new Date().getFullYear();
  return `FAM-${year}-${nano()}`;
}

function generateSubmissionId(villageName) {
  const villageCode = String(villageName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X');
  const villageSequence = String(randomInt(1000)).padStart(3, '0');
  const recordCode = String(randomInt(10000)).padStart(4, '0');
  return `RAJ-${villageCode}${villageSequence}-${recordCode}`;
}

module.exports = { generateFamilyKey, generateSubmissionId };
