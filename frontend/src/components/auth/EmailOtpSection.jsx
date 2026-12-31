import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MailCheck, RefreshCw, ShieldCheck } from 'lucide-react';

export default function EmailOtpSection({
  email,
  onVerify,
  onResend,
  loading = false,
  resending = false,
  errorMsg = '',
  heading = 'Email Verification',
  submitLabel = 'Verify OTP',
  resendLabel = 'Resend OTP',
  onCancel,
}) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [expirySeconds, setExpirySeconds] = useState(300); // 5 minutes
  const [localError, setLocalError] = useState('');
  const inputsRef = useRef([]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (expirySeconds <= 0) return;
    const t = setTimeout(() => setExpirySeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [expirySeconds]);

  const handleDigitChange = (index, val) => {
    const clean = val.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const next = [...digits];
      clean
        .slice(0, 6)
        .split('')
        .forEach((ch, offset) => {
          if (index + offset < 6) next[index + offset] = ch;
        });
      setDigits(next);
      setLocalError('');
      inputsRef.current[Math.min(5, index + clean.length)]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    setLocalError('');
    if (index < 5) inputsRef.current[index + 1]?.focus();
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
    pasted.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    setLocalError('');
    inputsRef.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  const handleVerifySubmit = (e) => {
    e.preventDefault();
    if (expirySeconds <= 0) {
      setLocalError('Verification code expired. Please click Resend OTP.');
      return;
    }
    const code = digits.join('');
    if (code.length !== 6) {
      setLocalError('Please enter all 6 digits from your email.');
      return;
    }
    setLocalError('');
    onVerify(code);
  };

  const handleResendClick = async () => {
    setDigits(['', '', '', '', '', '']);
    setLocalError('');
    const ok = await onResend();
    if (ok !== false) {
      setResendCooldown(60);
      setExpirySeconds(300);
      inputsRef.current[0]?.focus();
    }
  };

  const displayError = localError || errorMsg;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="mt-5 p-5 rounded-2xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#287C78]/15 text-[#287C78] flex items-center justify-center shrink-0">
            <MailCheck className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-base text-[#17324D] dark:text-white leading-none">
              {heading}
            </h3>
            <p className="text-[11px] text-[#687780] dark:text-slate-400 mt-1 truncate">
              6-digit code sent to <span className="font-semibold text-[#263238] dark:text-slate-200">{email}</span>
            </p>
          </div>
        </div>
        <span className="text-xs font-mono font-semibold text-[#17324D] dark:text-slate-200 bg-white dark:bg-[#13263A] px-2.5 py-1 rounded-lg border border-[#E2E7E5] dark:border-slate-700 shrink-0">
          {Math.floor(expirySeconds / 60)}:{String(expirySeconds % 60).padStart(2, '0')}
        </span>
      </div>

      <form onSubmit={handleVerifySubmit} className="space-y-4">
        <div className="flex items-center justify-center gap-2" onPaste={handlePaste}>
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
              aria-label={`Email OTP digit ${idx + 1}`}
              className={`w-10 h-12 sm:w-11 sm:h-12 text-center text-lg font-display font-bold rounded-xl border bg-white dark:bg-[#13263A] transition-colors focus:outline-none ${
                displayError
                  ? 'border-[#B94B4B] text-[#B94B4B]'
                  : d
                  ? 'border-[#287C78] text-[#17324D] dark:text-white ring-2 ring-[#287C78]/20'
                  : 'border-[#E2E7E5] dark:border-slate-700 text-[#263238] dark:text-white focus:border-[#287C78]'
              }`}
            />
          ))}
        </div>

        {displayError && (
          <p className="text-xs text-[#B94B4B] font-medium text-center">{displayError}</p>
        )}

        <div className="flex items-center gap-2.5">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="civic-btn-outline px-4 py-2.5 text-xs"
            >
              Back
            </button>
          )}
          <button type="submit" disabled={loading} className="smart-btn-primary flex-1 py-2.5 text-sm">
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Verifying...
              </span>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                {submitLabel}
              </>
            )}
          </button>
        </div>
      </form>

      <div className="flex items-center justify-between text-xs text-[#687780] dark:text-slate-400 pt-1">
        <span>
          {resendCooldown > 0 ? `Resend available in ${resendCooldown}s` : 'Did not receive email?'}
        </span>
        <button
          type="button"
          disabled={resendCooldown > 0 || resending}
          onClick={handleResendClick}
          className="inline-flex items-center gap-1 font-semibold text-[#287C78] disabled:opacity-45 hover:underline"
        >
          <RefreshCw className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`} />
          {resendLabel}
        </button>
      </div>
    </motion.div>
  );
}
