import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
} from 'lucide-react';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import SmartCityBackground from '../../components/ui/SmartCityBackground';
import EmailOtpSection from '../../components/auth/EmailOtpSection';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState('email'); // email | otp | reset | success
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [otpError, setOtpError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSendResetCode = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      toast.success(data.message || 'Verification code sent to your email.');
      setStep('otp');
    } catch (err) {
      setErrorMsg(
        !err.response
          ? 'Cannot connect to backend server (port 5000). Please start the server.'
          : err.response?.data?.message || 'Unable to send reset code.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (otp) => {
    setOtpError('');
    setVerifying(true);
    try {
      const { data } = await api.post('/auth/forgot-password/verify', {
        email: email.trim(),
        otp,
      });
      setResetToken(data.resetToken);
      toast.success(data.message || 'OTP verified. Enter your new password.');
      setStep('reset');
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Invalid or expired verification code.');
    } finally {
      setVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    setResending(true);
    setOtpError('');
    try {
      const { data } = await api.post('/auth/resend-otp', {
        email: email.trim(),
        purpose: 'reset',
      });
      toast.success(data.message || 'Verification code sent to your email.');
      return true;
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Could not resend verification code.');
      return false;
    } finally {
      setResending(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        resetToken,
        newPassword,
        confirmPassword,
      });
      toast.success(data.message || 'Password updated successfully.');
      setStep('success');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4">
      <SmartCityBackground />

      <div className="max-w-md w-full mb-3">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17324D] dark:text-slate-300 hover:text-[#287C78] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sign In
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white dark:bg-[#13263A] border border-[#E2E7E5] dark:border-slate-700 rounded-2xl p-7 sm:p-8 shadow-elevated"
      >
        <div className="w-12 h-12 rounded-xl bg-[#17324D]/8 dark:bg-[#287C78]/20 text-[#17324D] dark:text-[#4EA8A3] flex items-center justify-center mb-5">
          {step === 'success' ? <CheckCircle2 className="w-6 h-6 text-[#34785B]" /> : <KeyRound className="w-6 h-6" />}
        </div>

        <h1 className="font-display font-bold text-2xl text-[#17324D] dark:text-white">
          {step === 'success' ? 'Password Restored' : 'Reset Password'}
        </h1>
        <p className="text-sm text-[#687780] dark:text-slate-400 mt-1">
          {step === 'email'
            ? 'Enter your registered email to receive a 6-digit verification code.'
            : step === 'otp'
            ? 'Enter the 6-digit code sent to your Gmail address.'
            : step === 'reset'
            ? 'Create and confirm your new account password.'
            : 'Your password has been securely updated. Redirecting to login...'}
        </p>

        {errorMsg && (
          <div className="mt-4 p-3 rounded-xl bg-[#B94B4B]/10 border border-[#B94B4B]/30 text-[#B94B4B] text-xs font-medium">
            {errorMsg}
          </div>
        )}

        {step === 'email' && (
          <form onSubmit={handleSendResetCode} className="mt-6 space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Registered email address"
                className="smart-input pl-10"
              />
            </div>
            <button type="submit" disabled={loading} className="smart-btn-primary w-full py-3 text-sm">
              {loading ? 'Sending Code...' : 'Send Email Verification Code'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {step === 'otp' && (
          <EmailOtpSection
            heading="Reset Verification"
            email={email.trim()}
            onVerify={handleVerifyOtp}
            onResend={handleResendOtp}
            loading={verifying}
            resending={resending}
            errorMsg={otpError}
            submitLabel="Verify Code"
            resendLabel="Resend OTP"
            onCancel={() => {
              setStep('email');
              setOtpError('');
            }}
          />
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 block">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="smart-input pl-10 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#687780] hover:text-[#17324D]"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5 block">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="smart-input pl-10 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#687780] hover:text-[#17324D]"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="smart-btn-primary w-full py-3 text-sm">
              {loading ? 'Updating Password...' : 'Confirm New Password'}
            </button>
          </form>
        )}

        {step === 'success' && (
          <button onClick={() => navigate('/login')} className="smart-btn-primary w-full py-3 text-sm mt-6">
            Return to Login <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </motion.div>
    </div>
  );
}
