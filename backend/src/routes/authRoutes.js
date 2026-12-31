import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  register,
  verifyRegisterOtp,
  login,
  verifyLoginOtp,
  adminLogin,
  verifyAdminLoginOtp,
  resendEmailOtp,
  forgotPassword,
  verifyForgotPasswordOtp,
  resetPassword,
  getMe,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { uploadAvatar } from '../middleware/upload.js';

const router = express.Router();

const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many OTP requests. Please wait 15 minutes and try again.' },
});

const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many verification attempts. Please wait and try again.' },
});

router.post('/register', otpRequestLimiter, uploadAvatar.single('avatar'), register);
router.post('/register/verify', otpVerifyLimiter, verifyRegisterOtp);

router.post('/login', otpRequestLimiter, login);
router.post('/login/verify', otpVerifyLimiter, verifyLoginOtp);

router.post('/admin-login', otpRequestLimiter, adminLogin);
router.post('/admin-login/verify', otpVerifyLimiter, verifyAdminLoginOtp);

router.post('/resend-otp', otpRequestLimiter, resendEmailOtp);
router.post('/forgot-password', otpRequestLimiter, forgotPassword);
router.post('/forgot-password/verify', otpVerifyLimiter, verifyForgotPasswordOtp);
router.post('/reset-password', otpVerifyLimiter, resetPassword);

router.get('/me', protect, getMe);
router.put('/profile', protect, uploadAvatar.single('avatar'), updateProfile);
router.put('/change-password', protect, changePassword);

export default router;
