const express = require('express');
const {
  loginMember,
  getMemberProfile,
  updateMemberProfile,
} = require('../controllers/memberController');
const { protectMember } = require('../middleware/memberAuth');
const { loginLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/auth/login', loginLimiter, loginMember);
router.use(protectMember);
router.get('/profile', getMemberProfile);
router.put('/profile', updateMemberProfile);

module.exports = router;
