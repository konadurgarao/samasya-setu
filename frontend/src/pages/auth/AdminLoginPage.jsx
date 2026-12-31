import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Building2, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import SmartCityBackground from '../../components/ui/SmartCityBackground';
import EmailOtpSection from '../../components/auth/EmailOtpSection';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [phase, setPhase] = useState('credentials');
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [otpError, setOtpError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/admin-login', { email: email.trim(), password });
      setPhase('verify');
      toast.success(data.message || 'Verification code sent to your email.');
    } catch (err) {
      setErrorMsg(
        !err.response
          ? 'Cannot connect to backend server (port 5000). Please start the server.'
          : err.response?.data?.message || 'Administrative authentication failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAdminOtp = async (otp) => {
    setOtpError('');
    setVerifying(true);
    try {
      const { data } = await api.post('/auth/admin-login/verify', {
        email: email.trim(),
        otp,
      });
      setSession(data.token, data.user);
      toast.success(`Authorized: ${data.user.name}`);
      navigate(data.user.role === 'superadmin' ? '/superadmin/dashboard' : '/admin/dashboard');
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Admin verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setOtpError('');
    try {
      const { data } = await api.post('/auth/resend-otp', {
        email: email.trim(),
        purpose: 'login',
        isAdmin: true,
      });
      toast.success(data.message || 'Fresh verification code sent.');
      return true;
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Could not resend verification code.');
      return false;
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4">
      <SmartCityBackground />

      <div className="max-w-4xl w-full mb-4 px-1 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17324D] dark:text-slate-300 hover:text-[#287C78] transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Welcome
        </Link>
        <Link to="/login" className="text-xs font-semibold text-[#287C78] hover:underline">
          Switch to Citizen Login →
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 bg-white dark:bg-[#13263A] rounded-2xl border border-[#E2E7E5] dark:border-slate-700 overflow-hidden shadow-elevated"
      >
        {/* Left Authority Info */}
        <div className="p-8 bg-[#17324D] text-white flex flex-col justify-between">
          <div className="space-y-5">
            <div className="w-12 h-12 rounded-xl bg-[#287C78] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D9A441]">
                Municipal Authority Access
              </span>
              <h2 className="font-display font-bold text-2xl text-white mt-1">
                Ward & Super Admin Portal
              </h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Authorized municipal officers and super administrators must complete email OTP verification before accessing governance consoles.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-white/15 flex items-center gap-3 text-xs text-slate-300">
            <Building2 className="w-4 h-4 text-[#D9A441] shrink-0" />
            <span>Role-based routing to Ward Admin or Super Admin Dashboard</span>
          </div>
        </div>

        {/* Right Form */}
        <div className="p-7 sm:p-8 flex flex-col justify-center">
          <h1 className="font-display font-bold text-xl text-[#17324D] dark:text-white">
            Administrator Sign In
          </h1>
          <p className="text-xs text-[#687780] dark:text-slate-400 mt-1 mb-5">
            Enter your official credentials to receive a 6-digit verification code.
          </p>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#B94B4B]/10 border border-[#B94B4B]/30 text-[#B94B4B] text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#263238] dark:text-slate-300 mb-1.5 block">
                Official Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  disabled={phase === 'verify'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@samasyasetu.gov.in"
                  className="smart-input pl-10 disabled:opacity-70"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#263238] dark:text-slate-300 mb-1.5 block">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  disabled={phase === 'verify'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="smart-input pl-10 pr-11 disabled:opacity-70"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#687780] hover:text-[#17324D] dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {phase === 'credentials' && (
              <button type="submit" disabled={loading} className="smart-btn-primary w-full py-3 text-sm mt-2">
                {loading ? 'Sending Email Code...' : 'Verify & Send Email Code'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </form>

          {phase === 'verify' && (
            <EmailOtpSection
              heading="Email Verification"
              email={email.trim()}
              onVerify={handleVerifyAdminOtp}
              onResend={handleResend}
              loading={verifying}
              resending={resending}
              errorMsg={otpError}
              submitLabel="Verify & Open Console"
              resendLabel="Resend OTP"
              onCancel={() => {
                setPhase('credentials');
                setOtpError('');
              }}
            />
          )}

          <div className="mt-6 pt-4 border-t border-[#E2E7E5] dark:border-slate-700 flex items-center justify-between text-xs text-[#687780] dark:text-slate-400">
            <Link to="/login" className="hover:text-[#17324D] dark:hover:text-white font-medium">
              Citizen Login
            </Link>
            <Link to="/forgot-password" className="text-[#287C78] hover:underline font-medium">
              Reset Password
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
