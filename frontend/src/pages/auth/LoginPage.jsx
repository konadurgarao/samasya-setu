import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import SmartCityBackground from '../../components/ui/SmartCityBackground';
import EmailOtpSection from '../../components/auth/EmailOtpSection';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();

  const [email, setEmail] = useState(() => localStorage.getItem('samasya_remember_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('samasya_remember_email')));

  const [phase, setPhase] = useState('credentials'); // credentials | verify
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [otpError, setOtpError] = useState('');

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', {
        email: email.trim(),
        password,
      });

      if (rememberMe) {
        localStorage.setItem('samasya_remember_email', email.trim());
      } else {
        localStorage.removeItem('samasya_remember_email');
      }

      setPhase('verify');
      toast.success(data.message || 'Verification code sent to your email.');
    } catch (err) {
      if (!err.response) {
        setErrorMsg('Cannot connect to backend server (port 5000). Please start the server and try again.');
      } else {
        setErrorMsg(err.response?.data?.message || 'Unable to sign in.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOtpVerify = async (otp) => {
    setOtpError('');
    setVerifying(true);
    try {
      const { data } = await api.post('/auth/login/verify', {
        email: email.trim(),
        otp,
      });
      setSession(data.token, data.user);
      toast.success(`Welcome back, ${data.user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Verification failed.');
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
      });
      toast.success(data.message || `Fresh code sent to ${email.trim()}`);
      return true;
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Failed to resend verification code.');
      return false;
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4 sm:p-6">
      <SmartCityBackground />

      <div className="max-w-5xl w-full flex items-center justify-between mb-4 px-1">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17324D] dark:text-slate-300 hover:text-[#287C78] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Welcome
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-lg bg-white dark:bg-[#13263A] border border-[#E2E7E5] dark:border-slate-700 text-[#263238] dark:text-slate-200 hover:border-[#287C78] transition"
          aria-label="Toggle theme"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 bg-white dark:bg-[#13263A] border border-[#E2E7E5] dark:border-slate-700 rounded-2xl overflow-hidden shadow-elevated">
        {/* Left Civic Brand Column */}
        <div className="hidden lg:flex flex-col justify-between p-10 bg-[#17324D] text-white">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#287C78] flex items-center justify-center">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="font-display font-bold text-xl tracking-tight text-white">SAMASYASETU</h2>
                <p className="text-xs text-slate-300">Smart Community Issue Resolution</p>
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 text-[#D9A441]">
                Citizen Portal
              </span>
              <h3 className="font-display font-bold text-3xl leading-snug text-white">
                Report Issues & Track Civic Progress
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Sign in with your registered email and password, then verify the 6-digit code delivered to your Gmail inbox.
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-8 border-t border-white/15 text-xs text-slate-300">
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D9A441]" />
              Mandatory 6-digit Gmail OTP verification on every login
            </p>
            <p>Need an account? Register in under 60 seconds.</p>
          </div>
        </div>

        {/* Right Form Column */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="p-7 sm:p-10 flex flex-col justify-center"
        >
          <div className="mb-6">
            <h1 className="font-display font-bold text-2xl text-[#17324D] dark:text-white">
              Citizen Sign In
            </h1>
            <p className="text-sm text-[#687780] dark:text-slate-400 mt-1">
              Enter your registered email and password to receive a verification code.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#B94B4B]/10 border border-[#B94B4B]/30 text-[#B94B4B] text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#263238] dark:text-slate-300 mb-1.5 block">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  disabled={phase === 'verify'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="citizen@gmail.com"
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
                  placeholder="Enter your password"
                  className="smart-input pl-10 pr-11 disabled:opacity-70"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#687780] hover:text-[#17324D] dark:hover:text-white"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#687780] dark:text-slate-300 select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#E2E7E5] accent-[#287C78]"
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="text-[#287C78] hover:underline font-semibold">
                Forgot Password?
              </Link>
            </div>

            {phase === 'credentials' && (
              <button type="submit" disabled={loading} className="smart-btn-primary w-full py-3 text-sm">
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Sending Code to Email...
                  </span>
                ) : (
                  <>
                    Login & Send Verification Code <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
          </form>

          {phase === 'verify' && (
            <EmailOtpSection
              heading="Email Verification"
              email={email.trim()}
              onVerify={handleOtpVerify}
              onResend={handleResend}
              loading={verifying}
              resending={resending}
              errorMsg={otpError}
              submitLabel="Verify OTP & Sign In"
              resendLabel="Resend OTP"
              onCancel={() => {
                setPhase('credentials');
                setOtpError('');
              }}
            />
          )}

          <div className="mt-6 pt-5 border-t border-[#E2E7E5] dark:border-slate-700 flex items-center justify-between text-xs text-[#687780] dark:text-slate-400">
            <Link to="/register" className="hover:text-[#17324D] dark:hover:text-white font-semibold">
              Create Citizen Account
            </Link>
            <Link to="/admin/login" className="inline-flex items-center gap-1 text-[#287C78] font-semibold hover:underline">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Login
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
