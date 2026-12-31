import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Admin from '../models/Admin.js';
import PlatformSettings from '../models/PlatformSettings.js';
import { sendOtpEmail } from '../utils/emailService.js';
import { logActivity } from '../utils/activityLogger.js';
import { normalizeIndianMobile } from '../utils/phoneHelper.js';

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_OTP_ATTEMPTS = 5;

function signSessionToken(principal, principalType = 'user') {
  return jwt.sign(
    { id: principal._id, role: principal.role, principalType },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function getOtpSecret() {
  return process.env.OTP_SECRET || process.env.JWT_SECRET || 'samasya_setu_otp_hmac_fallback';
}

function hashOtp(email, purpose, otp) {
  return crypto
    .createHmac('sha256', getOtpSecret())
    .update(`${String(email).trim().toLowerCase()}:${purpose}:${String(otp).trim()}`)
    .digest('hex');
}

function timingSafeHexEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

// 1. CITIZEN REGISTRATION: Validate, hash password, deliver real 6-digit Gmail OTP
export const register = async (req, res) => {
  try {
    const settings = await PlatformSettings.findOne({ singletonKey: 'default' });
    if (settings && settings.allowPublicRegistration === false) {
      return res.status(403).json({ success: false, message: 'Public registration is currently disabled.' });
    }

    const { name, email, phone, mobileNumber, password, confirmPassword, address, ward } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const rawMobile = mobileNumber || phone || '';
    const normalizedMobile = rawMobile ? normalizeIndianMobile(rawMobile) : null;
    if (rawMobile && !normalizedMobile) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Indian mobile number.' });
    }

    const existing = await User.findOne({ email: normalizedEmail }).select('+otpLastSentAt');
    if (existing && existing.isVerified) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    if (existing?.otpLastSentAt && Date.now() - new Date(existing.otpLastSentAt).getTime() < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - new Date(existing.otpLastSentAt).getTime())) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSec} seconds before requesting a new verification code.`,
      });
    }

    if (normalizedMobile) {
      const phoneTaken = await User.findOne({
        $or: [{ mobileNumber: normalizedMobile }, { phone: normalizedMobile }],
        ...(existing ? { _id: { $ne: existing._id } } : {}),
      });
      if (phoneTaken && phoneTaken.isVerified) {
        return res.status(409).json({ success: false, message: 'This mobile number is already registered.' });
      }
    }

    const otp = generateSixDigitOtp();
    const otpHash = hashOtp(normalizedEmail, 'register', otp);
    const otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    const now = new Date();
    const avatarPath = req.file ? `/uploads/avatars/${req.file.filename}` : '';

    // Send real Gmail OTP before persisting/invalidating OTP state
    await sendOtpEmail({
      to: normalizedEmail,
      name: name.trim(),
      otp,
      purpose: 'register',
    });

    if (existing && !existing.isVerified) {
      existing.name = name.trim();
      existing.phone = normalizedMobile || '';
      existing.mobileNumber = normalizedMobile || undefined;
      existing.passwordHash = password;
      existing.password = undefined;
      existing.address = address?.trim() || '';
      existing.ward = ward || null;
      if (avatarPath) existing.avatar = avatarPath;
      existing.otpCodeHash = otpHash;
      existing.otpExpiresAt = otpExpiresAt;
      existing.otpPurpose = 'register';
      existing.otpAttempts = 0;
      existing.otpLastSentAt = now;
      await existing.save();
    } else {
      await User.create({
        name: name.trim(),
        email: normalizedEmail,
        phone: normalizedMobile || '',
        ...(normalizedMobile ? { mobileNumber: normalizedMobile } : {}),
        passwordHash: password,
        address: address?.trim() || '',
        ward: ward || null,
        avatar: avatarPath,
        role: 'citizen',
        isVerified: false,
        otpCodeHash: otpHash,
        otpExpiresAt,
        otpPurpose: 'register',
        otpAttempts: 0,
        otpLastSentAt: now,
      });
    }

    return res.status(201).json({
      success: true,
      requiresVerification: true,
      email: normalizedEmail,
      message: 'Verification code sent to your email.',
    });
  } catch (error) {
    console.error('Register error:', error.message);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Registration failed.',
    });
  }
};

// 2. VERIFY REGISTRATION EMAIL OTP
export const verifyRegisterOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and 6-digit verification code are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+otpCodeHash +otpExpiresAt +otpPurpose +otpAttempts'
    );
    if (!user) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }
    if (!user.otpCodeHash || !user.otpExpiresAt || user.otpPurpose !== 'register') {
      return res.status(400).json({ success: false, message: 'No active verification code. Click Resend OTP.' });
    }
    if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ success: false, message: 'Maximum verification attempts exceeded. Request a new OTP.' });
    }
    if (user.otpExpiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP Expired. Please click Resend OTP.' });
    }

    const incomingHash = hashOtp(normalizedEmail, 'register', otp);
    if (!timingSafeHexEqual(incomingHash, user.otpCodeHash)) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      await user.save();
      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${Math.max(0, MAX_OTP_ATTEMPTS - user.otpAttempts)} attempts remaining.`,
      });
    }

    user.isVerified = true;
    user.otpCodeHash = null;
    user.otpExpiresAt = null;
    user.otpPurpose = null;
    user.otpAttempts = 0;
    user.otpLastSentAt = null;
    await user.save();

    await logActivity({
      actor: user,
      action: 'Citizen verified Gmail OTP & activated account',
      entityType: 'Auth',
      entityId: user._id,
      details: `Email: ${user.email}`,
    });

    return res.json({
      success: true,
      message: 'Registration successful! Please log in.',
    });
  } catch (error) {
    console.error('Verify register OTP error:', error.message);
    return res.status(500).json({ success: false, message: 'Verification failed.' });
  }
};

// 3. CITIZEN LOGIN STEP 1: Validate Email + Password against MongoDB, then send 6-digit Gmail OTP
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email address and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+passwordHash +password +otpLastSentAt'
    );

    if (!user) {
      const isAdminAccount = await Admin.findOne({ email: normalizedEmail }).lean();
      if (isAdminAccount) {
        return res.status(403).json({
          success: false,
          message: 'This is an Administrator account. Please sign in at /admin/login.',
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Your account has been suspended. Contact administrator.' });
    }

    if (user.otpLastSentAt && Date.now() - new Date(user.otpLastSentAt).getTime() < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - new Date(user.otpLastSentAt).getTime())) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSec} seconds before requesting another OTP.`,
      });
    }

    const otp = generateSixDigitOtp();
    const otpHash = hashOtp(normalizedEmail, 'login', otp);

    await sendOtpEmail({
      to: user.email,
      name: user.name,
      otp,
      purpose: 'login',
    });

    user.otpCodeHash = otpHash;
    user.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    user.otpPurpose = 'login';
    user.otpAttempts = 0;
    user.otpLastSentAt = new Date();
    await user.save();

    return res.json({
      success: true,
      requiresVerification: true,
      email: user.email,
      message: 'Verification code sent to your email.',
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Login failed.',
    });
  }
};

// 4. CITIZEN LOGIN STEP 2: Verify 6-digit Gmail OTP & issue JWT
export const verifyLoginOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and 6-digit verification code are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail })
      .select('+otpCodeHash +otpExpiresAt +otpPurpose +otpAttempts')
      .populate('ward', 'name code')
      .populate('department', 'name code');

    if (!user || !user.isActive) {
      return res.status(403).json({ success: false, message: 'User account is unavailable.' });
    }
    if (!user.otpCodeHash || !user.otpExpiresAt || user.otpPurpose !== 'login') {
      return res.status(400).json({ success: false, message: 'No active verification code. Click Resend OTP.' });
    }
    if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ success: false, message: 'Maximum verification attempts exceeded. Request a new OTP.' });
    }
    if (user.otpExpiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP Expired. Please click Resend OTP.' });
    }

    const incomingHash = hashOtp(normalizedEmail, 'login', otp);
    if (!timingSafeHexEqual(incomingHash, user.otpCodeHash)) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      await user.save();
      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${Math.max(0, MAX_OTP_ATTEMPTS - user.otpAttempts)} attempts remaining.`,
      });
    }

    user.isVerified = true;
    user.otpCodeHash = null;
    user.otpExpiresAt = null;
    user.otpPurpose = null;
    user.otpAttempts = 0;
    user.otpLastSentAt = null;
    user.lastLoginAt = new Date();
    await user.save();

    const token = signSessionToken(user, 'user');
    await logActivity({
      actor: user,
      action: 'Citizen authenticated with Gmail OTP',
      entityType: 'Auth',
      entityId: user._id,
      details: `Email: ${user.email}`,
    });

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    console.error('Login OTP verification error:', error.message);
    return res.status(500).json({ success: false, message: 'Verification failed.' });
  }
};

// 5. ADMIN LOGIN STEP 1: Verify Admin Email + Password, send 6-digit code to ADMIN EMAIL
export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Official email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const admin = await Admin.findOne({ email: normalizedEmail }).select('+passwordHash +otpLastSentAt');

    if (!admin || !(await admin.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid administrative credentials.' });
    }
    if (!['admin', 'superadmin'].includes(admin.role)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    if (!admin.isActive) {
      return res.status(403).json({ success: false, message: 'Administrator account is inactive.' });
    }

    if (admin.otpLastSentAt && Date.now() - new Date(admin.otpLastSentAt).getTime() < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - new Date(admin.otpLastSentAt).getTime())) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSec} seconds before requesting another OTP.`,
      });
    }

    const otp = generateSixDigitOtp();
    const otpHash = hashOtp(normalizedEmail, 'admin-login', otp);

    await sendOtpEmail({
      to: admin.email,
      name: admin.name,
      otp,
      purpose: 'login',
    });

    admin.otpCodeHash = otpHash;
    admin.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    admin.otpAttempts = 0;
    admin.otpLastSentAt = new Date();
    await admin.save();

    return res.json({
      success: true,
      requiresVerification: true,
      email: admin.email,
      message: 'Verification code sent to your email.',
    });
  } catch (error) {
    console.error('Admin login error:', error.message);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Admin authentication failed.',
    });
  }
};

// 6. ADMIN LOGIN STEP 2: Verify 6-digit Gmail OTP & issue Admin JWT
export const verifyAdminLoginOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Official email and 6-digit code are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const admin = await Admin.findOne({ email: normalizedEmail })
      .select('+otpCodeHash +otpExpiresAt +otpAttempts')
      .populate('ward', 'name code')
      .populate('department', 'name code');

    if (!admin || !admin.isActive) {
      return res.status(403).json({ success: false, message: 'Administrator account unavailable.' });
    }
    if (!admin.otpCodeHash || !admin.otpExpiresAt) {
      return res.status(400).json({ success: false, message: 'No active verification code. Click Resend OTP.' });
    }
    if (admin.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ success: false, message: 'Maximum verification attempts exceeded. Request a new OTP.' });
    }
    if (admin.otpExpiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP Expired. Please click Resend OTP.' });
    }

    const incomingHash = hashOtp(normalizedEmail, 'admin-login', otp);
    if (!timingSafeHexEqual(incomingHash, admin.otpCodeHash)) {
      admin.otpAttempts = (admin.otpAttempts || 0) + 1;
      await admin.save();
      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${Math.max(0, MAX_OTP_ATTEMPTS - admin.otpAttempts)} attempts remaining.`,
      });
    }

    admin.otpCodeHash = null;
    admin.otpExpiresAt = null;
    admin.otpAttempts = 0;
    admin.otpLastSentAt = null;
    admin.lastLoginAt = new Date();
    await admin.save();

    await logActivity({
      actor: admin,
      action: `${admin.role === 'superadmin' ? 'Super Admin' : 'Admin'} authenticated via Gmail OTP`,
      entityType: 'Auth',
      entityId: admin._id,
      details: `Portal login by ${admin.email}`,
    });

    const token = signSessionToken(admin, 'admin');
    return res.json({
      success: true,
      message: 'Administrative authentication successful.',
      token,
      user: admin.toSafeObject(),
    });
  } catch (error) {
    console.error('Admin OTP verification error:', error.message);
    return res.status(500).json({ success: false, message: 'Admin verification failed.' });
  }
};

// 7. RESEND EMAIL OTP (60-second cooldown, invalidates older unused OTP after delivery)
export const resendEmailOtp = async (req, res) => {
  try {
    const { email, purpose = 'login', isAdmin = false } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email address is required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPurpose = purpose === 'forgot-password' ? 'reset' : purpose;
    let account = null;
    let resolvedPurpose = normalizedPurpose;

    if (isAdmin) {
      account = await Admin.findOne({ email: normalizedEmail }).select('+otpLastSentAt');
      resolvedPurpose = normalizedPurpose === 'reset' ? 'reset' : 'admin-login';
    } else {
      account = await User.findOne({ email: normalizedEmail }).select('+otpLastSentAt');
      if (!account) {
        account = await Admin.findOne({ email: normalizedEmail }).select('+otpLastSentAt');
        if (account && normalizedPurpose !== 'reset') resolvedPurpose = 'admin-login';
      }
    }

    if (!account) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    if (account.otpLastSentAt && Date.now() - new Date(account.otpLastSentAt).getTime() < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - new Date(account.otpLastSentAt).getTime())) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSec} seconds before requesting a new code.`,
      });
    }

    const otp = generateSixDigitOtp();
    const otpHash = hashOtp(normalizedEmail, resolvedPurpose, otp);

    await sendOtpEmail({
      to: account.email,
      name: account.name,
      otp,
      purpose: resolvedPurpose === 'reset' ? 'reset' : resolvedPurpose === 'register' ? 'register' : 'login',
    });

    account.otpCodeHash = otpHash;
    account.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    if ('otpPurpose' in account) account.otpPurpose = resolvedPurpose;
    account.otpAttempts = 0;
    account.otpLastSentAt = new Date();
    await account.save();

    return res.json({
      success: true,
      message: 'Verification code sent to your email.',
    });
  } catch (error) {
    console.error('Resend OTP error:', error.message);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to resend verification code.',
    });
  }
};

// 8. FORGOT PASSWORD STEP 1: Send Reset OTP to Gmail
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Please enter your registered email address.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    let principal = await User.findOne({ email: normalizedEmail }).select('+otpLastSentAt');
    if (!principal) {
      principal = await Admin.findOne({ email: normalizedEmail }).select('+otpLastSentAt');
    }
    if (!principal) {
      return res.status(404).json({ success: false, message: 'No account found with that email address.' });
    }

    if (principal.otpLastSentAt && Date.now() - new Date(principal.otpLastSentAt).getTime() < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - new Date(principal.otpLastSentAt).getTime())) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSec} seconds before requesting another code.`,
      });
    }

    const otp = generateSixDigitOtp();
    const otpHash = hashOtp(normalizedEmail, 'reset', otp);

    await sendOtpEmail({
      to: principal.email,
      name: principal.name,
      otp,
      purpose: 'reset',
    });

    principal.otpCodeHash = otpHash;
    principal.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    if ('otpPurpose' in principal) principal.otpPurpose = 'reset';
    principal.otpAttempts = 0;
    principal.otpLastSentAt = new Date();
    await principal.save();

    return res.json({
      success: true,
      email: principal.email,
      message: 'Verification code sent to your email.',
    });
  } catch (error) {
    console.error('Forgot password error:', error.message);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to send reset code.',
    });
  }
};

// 9. FORGOT PASSWORD STEP 2: Verify Reset OTP (single-use) & issue short-lived resetToken
export const verifyForgotPasswordOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and 6-digit verification code are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    let principal = await User.findOne({ email: normalizedEmail }).select(
      '+otpCodeHash +otpExpiresAt +otpPurpose +otpAttempts'
    );
    let principalType = 'user';
    if (!principal) {
      principal = await Admin.findOne({ email: normalizedEmail }).select(
        '+otpCodeHash +otpExpiresAt +otpAttempts'
      );
      principalType = 'admin';
    }

    if (!principal || !principal.otpCodeHash || !principal.otpExpiresAt) {
      return res.status(400).json({ success: false, message: 'No active reset code. Request a new one.' });
    }
    if (principal.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ success: false, message: 'Maximum verification attempts exceeded. Request a new code.' });
    }
    if (principal.otpExpiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP Expired. Please request a new one.' });
    }

    const incomingHash = hashOtp(normalizedEmail, 'reset', otp);
    if (!timingSafeHexEqual(incomingHash, principal.otpCodeHash)) {
      principal.otpAttempts = (principal.otpAttempts || 0) + 1;
      await principal.save();
      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${Math.max(0, MAX_OTP_ATTEMPTS - principal.otpAttempts)} attempts remaining.`,
      });
    }

    // Consume single-use OTP immediately and bind a single-use reset session ID
    const resetJti = crypto.randomUUID();
    principal.otpCodeHash = hashOtp(normalizedEmail, 'reset-session', resetJti);
    principal.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    if ('otpPurpose' in principal) principal.otpPurpose = 'reset';
    principal.otpAttempts = 0;
    principal.otpLastSentAt = null;
    await principal.save();

    const resetToken = jwt.sign(
      { id: principal._id, email: principal.email, principalType, purpose: 'password-reset', jti: resetJti },
      process.env.JWT_SECRET,
      { expiresIn: '5m' }
    );

    return res.json({
      success: true,
      resetToken,
      message: 'OTP verified. Please enter your new password.',
    });
  } catch (error) {
    console.error('Verify reset OTP error:', error.message);
    return res.status(500).json({ success: false, message: 'OTP verification failed.' });
  }
};

// 10. FORGOT PASSWORD STEP 3: Update Password using resetToken (or direct OTP fallback)
export const resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword, confirmPassword } = req.body;
    if (!resetToken || !newPassword) {
      return res.status(400).json({ success: false, message: 'Reset session and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }
    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
      if (decoded.purpose !== 'password-reset') throw new Error('Invalid reset token');
    } catch {
      return res.status(401).json({ success: false, message: 'Reset session expired. Please request a new OTP.' });
    }

    const Model = decoded.principalType === 'admin' ? Admin : User;
    const principal = await Model.findById(decoded.id).select('+passwordHash +password +otpCodeHash +otpExpiresAt');
    if (!principal) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    const expectedSessionHash = decoded.jti ? hashOtp(principal.email, 'reset-session', decoded.jti) : null;
    if (!expectedSessionHash || !timingSafeHexEqual(expectedSessionHash, principal.otpCodeHash)) {
      return res.status(401).json({ success: false, message: 'Reset session has already been used or superseded. Please request a new OTP.' });
    }

    principal.passwordHash = newPassword;
    if ('password' in principal) principal.password = undefined;
    if ('isVerified' in principal) principal.isVerified = true;
    principal.otpCodeHash = null;
    principal.otpExpiresAt = null;
    if ('otpPurpose' in principal) principal.otpPurpose = null;
    principal.otpAttempts = 0;
    await principal.save();

    await logActivity({
      actor: principal,
      action: 'Password reset via Gmail OTP',
      entityType: 'Auth',
      entityId: principal._id,
      details: `Email: ${principal.email}`,
    });

    return res.json({ success: true, message: 'Password updated successfully. You can now sign in.' });
  } catch (error) {
    console.error('Reset password error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to reset password.' });
  }
};

export const getMe = async (req, res) => {
  return res.json({ success: true, user: req.user.toSafeObject() });
};

export const updateProfile = async (req, res) => {
  try {
    const { name, phone, mobileNumber, address, ward, settings } = req.body;
    const isAdminPrincipal = ['admin', 'superadmin'].includes(req.user.role);
    const Model = isAdminPrincipal ? Admin : User;
    const account = await Model.findById(req.user._id);

    if (!account) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    if (name) account.name = name.trim();
    const rawMobile = mobileNumber ?? phone;
    if (rawMobile) {
      const normalized = normalizeIndianMobile(rawMobile);
      if (!normalized) {
        return res.status(400).json({ success: false, message: 'Invalid Indian mobile number (+91).' });
      }
      account.mobileNumber = normalized;
      if (!isAdminPrincipal) account.phone = normalized;
    }
    if (!isAdminPrincipal && address !== undefined) account.address = address.trim();
    if (ward !== undefined) account.ward = ward || null;
    if (!isAdminPrincipal && req.file) {
      account.avatar = `/uploads/avatars/${req.file.filename}`;
    }
    if (!isAdminPrincipal && settings) {
      const parsedSettings = typeof settings === 'string' ? JSON.parse(settings) : settings;
      account.settings = {
        ...account.settings?.toObject?.(),
        ...account.settings,
        ...parsedSettings,
      };
    }

    await account.save();
    await account.populate('ward', 'name code');
    await account.populate('department', 'name code');

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: account.toSafeObject(),
    });
  } catch (error) {
    console.error('Update profile error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new passwords are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }

    const isAdminPrincipal = ['admin', 'superadmin'].includes(req.user.role);
    const Model = isAdminPrincipal ? Admin : User;
    const account = await Model.findById(req.user._id).select('+passwordHash +password');
    const isMatch = await account.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    account.passwordHash = newPassword;
    if ('password' in account) account.password = undefined;
    await account.save();

    await logActivity({
      actor: account,
      action: 'Password changed',
      entityType: 'Auth',
      entityId: account._id,
      details: 'Account security updated',
    });

    return res.json({ success: true, message: 'Password changed successfully.' });
  } catch (error) {
    console.error('Change password error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to change password.' });
  }
};
