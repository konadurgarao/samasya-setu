import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Moon,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import api from '../../utils/api';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import SmartCityBackground from '../../components/ui/SmartCityBackground';
import EmailOtpSection from '../../components/auth/EmailOtpSection';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();

  const [wards, setWards] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobileDigits: '',
    ward: '',
    address: '',
    password: '',
    confirmPassword: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [phase, setPhase] = useState('form'); // form | verify | success
  const [errorMsg, setErrorMsg] = useState('');
  const [otpError, setOtpError] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    api
      .get('/wards')
      .then((res) => setWards(res.data?.wards || []))
      .catch(() => {});
  }, []);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleSendCode = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanDigits = form.mobileDigits.replace(/\D/g, '');
    if (form.name.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (cleanDigits && !/^[6-9]\d{9}$/.test(cleanDigits)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (form.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSendingCode(true);
    try {
      const { data } = await api.post('/auth/register', {
        name: form.name.trim(),
        email: form.email.trim(),
        mobileNumber: cleanDigits ? `+91${cleanDigits}` : '',
        password: form.password,
        confirmPassword: form.confirmPassword,
        address: form.address.trim(),
        ward: form.ward || '',
      });

      setPhase('verify');
      toast.success(data.message || 'Verification code sent to your email.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to send email verification code.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifyOtp = async (otp) => {
    setOtpError('');
    setVerifying(true);
    try {
      await api.post('/auth/register/verify', {
        email: form.email.trim(),
        otp,
      });
      setPhase('success');
      toast.success('Registration Successful! Please sign in.');
      setTimeout(() => navigate('/login'), 1500);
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
        email: form.email.trim(),
        purpose: 'register',
      });
      toast.success(data.message || `New verification code sent to ${form.email.trim()}`);
      return true;
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Could not resend code.');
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
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
          className="hidden lg:flex flex-col justify-between p-10 bg-[#17324D] text-white"
        >
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#287C78] flex items-center justify-center">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="font-display font-bold text-lg tracking-tight block leading-none">
                  SAMASYASETU
                </span>
                <span className="text-[10px] tracking-wider uppercase text-slate-300">Civic Issue Portal</span>
              </div>
            </Link>
            <h2 className="font-display font-bold text-3xl mt-10 leading-snug">
              Register with Email Verification
            </h2>
            <p className="text-slate-300 text-sm mt-3 leading-relaxed">
              Enter your details and click Send OTP to receive a 6-digit verification code directly in your Gmail inbox.
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-300 border-t border-white/15 pt-4">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D9A441]" />
              Gmail OTP Protected
            </span>
            <Link to="/admin/login" className="inline-flex items-center gap-1 text-[#D9A441] hover:underline">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Portal
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
          className="p-7 sm:p-10 flex flex-col justify-center"
        >
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700 mb-6">
            <Link
              to="/login"
              className="py-2 text-center rounded-lg text-xs font-semibold text-[#687780] dark:text-slate-300 hover:text-[#17324D] transition"
            >
              Sign In
            </Link>
            <div className="py-2 text-center rounded-lg text-xs font-bold bg-[#17324D] dark:bg-[#287C78] text-white shadow-sm">
              Sign Up
            </div>
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#17324D] dark:text-white">
            Citizen Registration
          </h1>
          <p className="text-sm text-[#687780] dark:text-slate-400 mt-1">
            Create your account with email verification.
          </p>

          {phase === 'success' ? (
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="mt-8 p-6 rounded-2xl bg-[#34785B]/10 border border-[#34785B]/30 text-center space-y-3"
            >
              <CheckCircle2 className="w-12 h-12 text-[#34785B] mx-auto" />
              <h2 className="font-display font-bold text-xl text-[#17324D] dark:text-white">
                Registration Successful
              </h2>
              <p className="text-xs text-[#687780] dark:text-slate-300">
                Your email is verified and your account is saved. Redirecting to Login...
              </p>
            </motion.div>
          ) : (
            <>
              {errorMsg && (
                <div className="mt-4 p-3 rounded-xl bg-[#B94B4B]/10 border border-[#B94B4B]/30 text-[#B94B4B] text-xs font-medium">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSendCode} className="mt-5 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      disabled={phase === 'verify'}
                      value={form.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="smart-input pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">
                    Email Address (Verification code will be sent here)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      disabled={phase === 'verify'}
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="you@example.com"
                      className="smart-input pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">
                    Contact Mobile Number (+91)
                  </label>
                  <div className="flex gap-2">
                    <span className="px-3.5 py-2.5 rounded-xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700 text-sm font-bold text-[#287C78] flex items-center">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      disabled={phase === 'verify'}
                      value={form.mobileDigits}
                      onChange={(e) => updateField('mobileDigits', e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit mobile number"
                      className="smart-input flex-1 font-mono tracking-wider"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        disabled={phase === 'verify'}
                        value={form.password}
                        onChange={(e) => updateField('password', e.target.value)}
                        placeholder="Min 6 chars"
                        className="smart-input pl-10 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#287C78]"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        required
                        disabled={phase === 'verify'}
                        value={form.confirmPassword}
                        onChange={(e) => updateField('confirmPassword', e.target.value)}
                        placeholder="Confirm"
                        className="smart-input pl-10 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#287C78]"
                      >
                        {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">
                      Address
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        disabled={phase === 'verify'}
                        value={form.address}
                        onChange={(e) => updateField('address', e.target.value)}
                        placeholder="Street & Locality"
                        className="smart-input pl-10"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1 block">
                      Ward (Optional)
                    </label>
                    <select
                      disabled={phase === 'verify'}
                      value={form.ward}
                      onChange={(e) => updateField('ward', e.target.value)}
                      className="smart-input"
                    >
                      <option value="">Select Ward</option>
                      {wards.map((w) => (
                        <option key={w._id} value={w._id}>
                          {w.code} — {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {phase === 'form' && (
                  <button type="submit" disabled={sendingCode} className="smart-btn-primary w-full py-3 text-sm mt-2">
                    <Send className="w-4 h-4" />
                    {sendingCode ? 'Sending Code...' : 'Send OTP'}
                  </button>
                )}
              </form>

              {phase === 'verify' && (
                <EmailOtpSection
                  heading="Email Verification"
                  email={form.email.trim()}
                  onVerify={handleVerifyOtp}
                  onResend={handleResend}
                  loading={verifying}
                  resending={resending}
                  errorMsg={otpError}
                  submitLabel="Verify OTP"
                  resendLabel="Resend OTP"
                  onCancel={() => {
                    setPhase('form');
                    setOtpError('');
                  }}
                />
              )}
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
