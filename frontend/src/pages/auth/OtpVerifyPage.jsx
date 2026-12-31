import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Terminal,
  XCircle,
} from 'lucide-react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import SmartCityBackground from '../../components/ui/SmartCityBackground';

function loadSavedContext(locationState) {
  if (locationState?.email) return locationState;
  try {
    const raw = sessionStorage.getItem('samasya_otp_ctx');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function OtpVerifyPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const toast = useToast();

  const initialCtx = loadSavedContext(location.state);

  const [email, setEmail] = useState(initialCtx.email || '');
  const [editingEmail, setEditingEmail] = useState(!initialCtx.email);
  const [purpose] = useState(initialCtx.purpose || 'register');
  const [previewUrl, setPreviewUrl] = useState(initialCtx.emailPreviewUrl || '');
  const [deliveryMode, setDeliveryMode] = useState(initialCtx.deliveryMode || '');
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | success | error
  const [errorMsg, setErrorMsg] = useState('');
  const inputsRef = useRef([]);

  useEffect(() => {
    if (email) {
      sessionStorage.setItem(
        'samasya_otp_ctx',
        JSON.stringify({ email, purpose, emailPreviewUrl: previewUrl, deliveryMode })
      );
    }
  }, [email, purpose, previewUrl, deliveryMode]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const handleDigitChange = (index, val) => {
    const onlyDigits = val.replace(/\D/g, '');
    if (!onlyDigits) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    // Support typing or autofilling multiple digits into one box
    if (onlyDigits.length > 1) {
      const chars = onlyDigits.slice(0, 6).split('');
      const next = [...digits];
      chars.forEach((ch, offset) => {
        if (index + offset < 6) next[index + offset] = ch;
      });
      setDigits(next);
      setStatus('idle');
      setErrorMsg('');
      const targetIdx = Math.min(5, index + chars.length);
      inputsRef.current[targetIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = onlyDigits;
    setDigits(next);
    setStatus('idle');
    setErrorMsg('');
    if (index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((ch, i) => {
      next[i] = ch;
    });
    setDigits(next);
    setStatus('idle');
    setErrorMsg('');
    inputsRef.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const otp = digits.join('');
    if (!email.trim()) {
      setStatus('error');
      setErrorMsg('Please enter your registered email address.');
      return;
    }
    if (otp.length !== 6) {
      setStatus('error');
      setErrorMsg('Please enter all 6 digits of your verification code.');
      return;
    }

    setLoading(true);
    setStatus('idle');
    setErrorMsg('');
    try {
      const { data } = await api.post('/auth/verify-otp', {
        email: email.trim(),
        otp,
        purpose,
      });
      setStatus('success');
      sessionStorage.removeItem('samasya_otp_ctx');
      toast.success(data.message);
      setTimeout(() => {
        if (purpose === 'register' && data.token) {
          setSession(data.token, data.user);
          navigate('/dashboard');
        } else {
          navigate('/login');
        }
      }, 900);
    } catch (err) {
      setStatus('error');
      const statusCode = err.response?.status;
      setErrorMsg(
        !err.response || statusCode >= 502
          ? 'Cannot connect to backend server (port 5000).'
          : err.response?.data?.message || 'OTP verification failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      toast.error('Please enter your email address first.');
      setEditingEmail(true);
      return;
    }
    setResending(true);
    setErrorMsg('');
    try {
      const { data } = await api.post('/auth/resend-otp', { email: email.trim(), purpose });
      setSecondsLeft(120);
      setDigits(['', '', '', '', '', '']);
      setStatus('idle');
      if (data.emailPreviewUrl) setPreviewUrl(data.emailPreviewUrl);
      if (data.deliveryMode) setDeliveryMode(data.deliveryMode);
      toast.success('Fresh 6-digit OTP dispatched!');
      inputsRef.current[0]?.focus();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resend OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4">
      <SmartCityBackground />

      <div className="max-w-md w-full mb-3">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-[#4EA8A3] hover:text-[#287C78] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sign In
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="max-w-md w-full glass-panel rounded-3xl p-7 sm:p-8 text-center shadow-2xl"
      >
        <motion.div
          animate={status === 'success' ? { scale: [1, 1.15, 1] } : {}}
          className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-5 border ${
            status === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
              : status === 'error'
              ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
              : 'bg-[#287C78] border-[#287C78]/25 text-[#287C78]'
          }`}
        >
          {status === 'success' ? (
            <CheckCircle2 className="w-8 h-8" />
          ) : status === 'error' ? (
            <XCircle className="w-8 h-8" />
          ) : (
            <MailCheck className="w-8 h-8" />
          )}
        </motion.div>

        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          Email OTP Verification
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
          Enter the 6-digit security code dispatched to your email.
        </p>

        {previewUrl && (
          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#287C78] border border-[#287C78]/25 text-xs font-semibold text-[#287C78] dark:text-[#4EA8A3] hover:bg-[#287C78] transition"
          >
            Open Dev Email Inbox (View OTP) <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}

        {!previewUrl && deliveryMode === 'dev-console' && (
          <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-left text-xs text-amber-600 dark:text-amber-300 flex items-start gap-2">
            <Terminal className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              SMTP is not configured in <code>server/.env</code>. Check your backend server terminal output for the generated 6-digit OTP code.
            </span>
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-5">
          {editingEmail ? (
            <div className="relative">
              <Mail className="w-4 h-4 text-[#287C78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter registered email"
                className="smart-input pl-10"
              />
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 text-xs bg-[#287C78] border border-[#287C78]/25 rounded-xl py-2 px-3">
              <span className="font-semibold text-[#287C78] truncate">{email}</span>
              <button
                type="button"
                onClick={() => setEditingEmail(true)}
                className="text-[11px] font-semibold text-slate-500 hover:text-[#287C78] shrink-0"
              >
                Change
              </button>
            </div>
          )}

          {/* Six Separate OTP Input Boxes */}
          <div className="flex items-center justify-center gap-2 sm:gap-2.5" onPaste={handlePaste}>
            {digits.map((d, idx) => (
              <input
                key={idx}
                ref={(el) => (inputsRef.current[idx] = el)}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                maxLength={6}
                value={d}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                aria-label={`OTP digit ${idx + 1}`}
                className={`w-11 h-14 sm:w-12 sm:h-14 text-center text-xl font-display font-bold rounded-xl border-2 bg-white/90 dark:bg-[#13263A] transition-all focus:outline-none focus:scale-105 ${
                  status === 'error'
                    ? 'border-rose-500 text-rose-400'
                    : d
                    ? 'border-[#287C78] text-[#287C78] dark:text-[#4EA8A3] shadow-card'
                    : 'border-slate-300 dark:border-[#287C78]/25 focus:border-[#287C78]'
                }`}
              />
            ))}
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-500 dark:text-rose-400 font-medium">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={loading || status === 'success'}
            className="smart-btn-primary w-full py-3 text-sm"
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Verifying Code...
              </span>
            ) : status === 'success' ? (
              'Verified! Redirecting...'
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                Verify & Activate
              </>
            )}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            {secondsLeft > 0
              ? `Resend in ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
              : 'Did not receive the code?'}
          </span>
          <button
            type="button"
            disabled={secondsLeft > 0 || resending}
            onClick={handleResend}
            className="inline-flex items-center gap-1 font-semibold text-[#287C78] disabled:opacity-40 hover:underline"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
            Resend OTP
          </button>
        </div>
      </motion.div>
    </div>
  );
}
