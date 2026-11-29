const jwt = require('jsonwebtoken');
const Family = require('../models/Family');

async function protectMember(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    return res.status(401).json({ success: false, message: 'Please log in to continue.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ success: false, message: 'Member login expired. Please log in again.' });
  }
  if (decoded.typ !== 'member' || !decoded.id) {
    return res.status(401).json({ success: false, message: 'Invalid member login.' });
  }

  try {
    const family = await Family.findById(decoded.id);
    if (!family) return res.status(401).json({ success: false, message: 'Member record no longer exists.' });
    req.member = family;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { protectMember };
