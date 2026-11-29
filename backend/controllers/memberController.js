const jwt = require('jsonwebtoken');
const Family = require('../models/Family');
const {
  normalizeIndianMobile,
  normalizeDateOfBirth,
  mobileLookupPattern,
} = require('../services/memberIdentity');

const LOGIN_FAILURE = 'Login failed. We could not find a member matching your mobile number and date of birth.';

function memberFormData(family) {
  const record = family.toObject ? family.toObject() : family;
  return {
    id: record._id,
    submissionId: record.submissionId,
    mainMember: record.mainMember,
    address: record.address,
    familyMembers: record.familyMembers || [],
    businessWork: record.businessWork || {},
    additionalInfo: record.additionalInfo || {},
  };
}

function signMemberToken(family) {
  return jwt.sign(
    { id: family._id, typ: 'member' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.MEMBER_JWT_EXPIRES_IN || '12h' }
  );
}

async function loginMember(req, res, next) {
  try {
    const mobile = normalizeIndianMobile(req.body.mobileNumber);
    const dateOfBirth = normalizeDateOfBirth(req.body.dateOfBirth);
    if (!mobile || !dateOfBirth) {
      return res.status(401).json({ success: false, message: LOGIN_FAILURE });
    }

    const matches = await Family.find({
      'mainMember.mobileNumber': mobileLookupPattern(mobile.nationalNumber),
    }).limit(10);
    const matchingMembers = matches.filter((family) => (
      normalizeDateOfBirth(family.mainMember?.dateOfBirth) === dateOfBirth
    ));
    if (matchingMembers.length !== 1) {
      return res.status(401).json({ success: false, message: LOGIN_FAILURE });
    }

    const family = matchingMembers[0];
    return res.json({
      success: true,
      message: 'Login successful.',
      data: {
        token: signMemberToken(family),
        family: memberFormData(family),
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function getMemberProfile(req, res) {
  return res.json({ success: true, data: { family: memberFormData(req.member) } });
}

function validAddress(address) {
  return Boolean(
    address
    && String(address.addressLine1 || '').trim().length >= 5
    && String(address.village || '').trim()
    && String(address.city || '').trim()
  );
}

async function updateMemberProfile(req, res, next) {
  try {
    const { mainMember, address, familyMembers, businessWork, additionalInfo, confirmed } = req.body;
    if (!confirmed) {
      return res.status(400).json({ success: false, message: 'Please confirm the information is correct before saving.' });
    }
    if (!mainMember || !Array.isArray(familyMembers) || !businessWork || !address) {
      return res.status(400).json({ success: false, message: 'Please complete the member and family details.' });
    }

    const fullName = String(mainMember.fullName || '').trim();
    const mobile = normalizeIndianMobile(mainMember.mobileNumber);
    const dateOfBirth = normalizeDateOfBirth(mainMember.dateOfBirth);
    if (fullName.length < 2 || fullName.length > 100) {
      return res.status(400).json({ success: false, message: 'Full name must be between 2 and 100 characters.' });
    }
    if (!mobile) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (!dateOfBirth) {
      return res.status(400).json({ success: false, message: 'Date of birth is required and must be valid.' });
    }
    if (!['Male', 'Female', 'Other'].includes(mainMember.gender)) {
      return res.status(400).json({ success: false, message: 'Please select a valid gender.' });
    }
    if (!['Single', 'Married', 'Widowed', 'Divorced'].includes(mainMember.maritalStatus)) {
      return res.status(400).json({ success: false, message: 'Please select a valid marital status.' });
    }
    if (!validAddress(address.current) || (!address.sameAsCurrent && !validAddress(address.permanent))) {
      return res.status(400).json({ success: false, message: 'Please complete the required address fields.' });
    }
    if (mainMember.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(mainMember.email).trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    const oldMobile = normalizeIndianMobile(req.member.mainMember.mobileNumber);
    if (!oldMobile || oldMobile.e164 !== mobile.e164) {
      const duplicate = await Family.findOne({
        _id: { $ne: req.member._id },
        'mainMember.mobileNumber': mobileLookupPattern(mobile.nationalNumber),
      }).select('_id').lean();
      if (duplicate) {
        return res.status(409).json({ success: false, message: 'This mobile number is already registered to another member.' });
      }
    }

    const firstAndRest = fullName.split(/\s+/);
    const cleanFamilyMembers = familyMembers.map((member) => {
      const clean = { ...member };
      delete clean._formId;
      return clean;
    });
    const nextMainMember = {
      ...req.member.mainMember.toObject(),
      ...mainMember,
      fullName,
      firstName: String(mainMember.firstName || firstAndRest[0] || '').trim(),
      surname: String(mainMember.surname || firstAndRest.slice(1).join(' ')).trim(),
      mobileNumber: mobile.nationalNumber,
      dateOfBirth,
    };
    const nextAddress = {
      current: { ...req.member.address.current.toObject(), ...address.current },
      permanent: {
        ...req.member.address.permanent.toObject(),
        ...(address.sameAsCurrent ? address.current : address.permanent),
      },
      sameAsCurrent: Boolean(address.sameAsCurrent),
    };

    req.member.set({
      mainMember: nextMainMember,
      address: nextAddress,
      familyMembers: cleanFamilyMembers,
      businessWork: { ...req.member.businessWork.toObject(), ...businessWork },
      additionalInfo: { ...req.member.additionalInfo.toObject(), ...(additionalInfo || {}) },
    });
    await req.member.save();

    return res.json({
      success: true,
      message: 'Member details updated successfully.',
      data: { family: memberFormData(req.member) },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'This mobile number is already registered to another member.' });
    }
    return next(error);
  }
}

module.exports = { loginMember, getMemberProfile, updateMemberProfile };
