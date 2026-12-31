import nodemailer from 'nodemailer';

function withTimeout(promise, ms = 12000) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Gmail SMTP connection timed out.')), ms)),
  ]);
}

export function isGmailSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

export async function sendOtpEmail({ to, name, otp, purpose = 'login' }) {
  if (!isGmailSmtpConfigured()) {
    const err = new Error(
      'Gmail SMTP is not configured. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM in backend/.env.'
    );
    err.status = 503;
    throw err;
  }

  const host = process.env.SMTP_HOST.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true';
  const user = process.env.SMTP_USER.trim();
  const pass = process.env.SMTP_PASS.trim();
  const from = process.env.SMTP_FROM?.trim() || process.env.EMAIL_FROM?.trim() || user;

  const subject =
    purpose === 'reset'
      ? 'SamasyaSetu - Password Reset Verification Code'
      : purpose === 'register'
      ? 'SamasyaSetu - Account Registration Verification Code'
      : 'SamasyaSetu - Login Verification Code';

  const title =
    purpose === 'reset'
      ? 'Password Reset Verification'
      : purpose === 'register'
      ? 'Verify Your Registration'
      : 'Login Verification';

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #071426; color: #f8fafc; border-radius: 16px; overflow: hidden; border: 1px solid #164e63;">
      <div style="background: linear-gradient(135deg, #1d4ed8, #7c3aed, #0891b2); padding: 28px 32px; text-align: center;">
        <h1 style="margin: 0; font-size: 24px; letter-spacing: 2px; color: #ffffff;">SAMASYA SETU</h1>
        <p style="margin: 6px 0 0; font-size: 13px; color: #cffafe;">Smart Community Issue Resolution Platform</p>
      </div>
      <div style="padding: 32px;">
        <h2 style="margin-top: 0; color: #22d3ee; font-size: 20px;">${title}</h2>
        <p style="color: #cbd5e1; line-height: 1.6;">Hello ${name || 'Citizen'},</p>
        <p style="color: #cbd5e1; line-height: 1.6;">
          Your 6-digit verification code is below. It is valid for <strong>5 minutes</strong> and can only be used once.
        </p>
        <div style="margin: 28px 0; text-align: center;">
          <span style="display: inline-block; padding: 16px 32px; font-size: 32px; font-weight: 700; letter-spacing: 10px; background: rgba(34, 211, 238, 0.12); border: 1px solid #22d3ee; border-radius: 12px; color: #67e8f9;">
            ${otp}
          </span>
        </div>
        <p style="color: #94a3b8; font-size: 13px; line-height: 1.5;">
          If you did not request this code, please ignore this email.
        </p>
      </div>
      <div style="background: #040d1a; padding: 16px 32px; text-align: center; font-size: 12px; color: #64748b;">
        SamasyaSetu Smart City Platform • Automated Security Mailer
      </div>
    </div>
  `;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 12000,
    auth: { user, pass },
  });

  try {
    const info = await withTimeout(
      transporter.sendMail({
        from,
        to,
        subject,
        text: `Hello ${name || 'Citizen'}, your SamasyaSetu verification code is ${otp}. Valid for 5 minutes.`,
        html,
      }),
      12000
    );
    return { messageId: info.messageId };
  } catch (err) {
    const rawMsg = err?.message || '';
    let friendly = 'Failed to send verification email via Gmail SMTP.';
    if (err?.code === 'EAUTH' || rawMsg.includes('535') || rawMsg.includes('BadCredentials')) {
      friendly =
        'Gmail SMTP rejected the credentials. Use your Gmail address as SMTP_USER and a 16-character Google App Password as SMTP_PASS.';
    } else if (err?.code === 'ETIMEDOUT' || err?.code === 'ESOCKET' || rawMsg.includes('timed out')) {
      friendly = 'Unable to reach smtp.gmail.com. Check your internet connection and firewall settings.';
    }
    const mailErr = new Error(friendly);
    mailErr.status = 502;
    throw mailErr;
  }
}
