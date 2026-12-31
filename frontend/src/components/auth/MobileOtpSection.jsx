import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, ShieldCheck, Smartphone } from 'lucide-react';

export default function MobileOtpSection({
  maskedMobile,
  onVerify,
  onResend,
  loading = false,
  resending = false,
  errorMsg = '',
  heading = 'Mobile Verification',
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
      setLocalError('Verification code expired (5 minutes). Please resend a new code.');
      return;
    }
    const code = digits.join('');
    if (code.length !== 6) {
      setLocalError('Please enter all 6 digits of the SMS verification code.');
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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-5 p-5 rounded-2xl bg-[#17324D] dark:bg-[#287C78] border border-[#287C78]/25 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#287C78]/15 text-[#287C78] flex items-center justify-center">
            <Smartphone className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white leading-none">
              {heading}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-[#4EA8A3] mt-1">
              Enter 6-digit OTP sent to <span className="font-mono font-semibold">{maskedMobile}</span>
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono font-semibold text-[#287C78]">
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
              aria-label={`SMS verification digit ${idx + 1}`}
              className={`w-10 h-12 sm:w-11 sm:h-13 text-center text-lg font-display font-bold rounded-xl border-2 bg-white/90 dark:bg-[#13263A] transition-all focus:outline-none focus:scale-105 ${
                displayError
                  ? 'border-rose-500 text-rose-400'
                  : d
                  ? 'border-[#287C78] text-[#287C78] dark:text-[#4EA8A3] shadow-card'
                  : 'border-slate-300 dark:border-[#287C78]/25 focus:border-[#287C78]'
              }`}
            />
          ))}
        </div>

        {displayError && (
          <p className="text-xs text-rose-500 dark:text-rose-400 font-medium text-center">{displayError}</p>
        )}

        <div className="flex items-center gap-2.5">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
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

      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
        <span>
          {resendCooldown > 0 ? `Resend available in ${resendCooldown}s` : 'Did not receive SMS?'}
        </span>
        <button
          type="button"
          disabled={resendCooldown > 0 || resending}
          onClick={handleResendClick}
          className="inline-flex items-center gap-1 font-semibold text-[#287C78] disabled:opacity-40 hover:underline"
        >
          <RefreshCw className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`} />
          {resendLabel}
        </button>
      </div>
    </motion.div>
  );
}
