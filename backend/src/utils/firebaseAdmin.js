import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'fs';
import { normalizeIndianMobile } from './phoneHelper.js';

let initialized = false;

function initFirebaseAdmin() {
  if (initialized || getApps().length > 0) {
    initialized = true;
    return true;
  }

  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH && fs.existsSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH)) {
      const raw = JSON.parse(fs.readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH, 'utf8'));
      initializeApp({ credential: cert(raw) });
      initialized = true;
      return true;
    }

    if (
      process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY
    ) {
      initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
      initialized = true;
      return true;
    }
  } catch (err) {
    console.error('Firebase Admin initialization error:', err.message);
  }
  return false;
}

export function isFirebaseAdminConfigured() {
  return initFirebaseAdmin();
}

export function isTwilioVerifyConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_VERIFY_SERVICE_SID
  );
}

export function getActiveSmsProvider() {
  if (isFirebaseAdminConfigured()) return 'firebase';
  if (isTwilioVerifyConfigured()) return 'twilio';
  return 'unconfigured';
}

export async function verifyFirebasePhoneToken(idToken, expectedMobile) {
  if (!initFirebaseAdmin()) {
    const err = new Error(
      'Firebase Phone Authentication is not configured on the server. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in server/.env.'
    );
    err.status = 503;
    throw err;
  }

  if (!idToken) {
    const err = new Error('Firebase phone verification token is required.');
    err.status = 400;
    throw err;
  }

  const decoded = await getAuth().verifyIdToken(idToken);
  const verifiedPhone = normalizeIndianMobile(decoded.phone_number);

  if (!verifiedPhone) {
    const err = new Error('Verified Firebase token does not contain a valid +91 phone number.');
    err.status = 400;
    throw err;
  }

  if (expectedMobile) {
    const normalizedExpected = normalizeIndianMobile(expectedMobile);
    if (normalizedExpected && verifiedPhone !== normalizedExpected) {
      const err = new Error('Verified mobile number does not match the account mobile number.');
      err.status = 403;
      throw err;
    }
  }

  return { uid: decoded.uid, phoneNumber: verifiedPhone };
}

export async function sendTwilioVerifyOtp(mobileNumber) {
  if (!isTwilioVerifyConfigured()) {
    const err = new Error('Twilio Verify is not configured in server/.env.');
    err.status = 503;
    throw err;
  }
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
  const authHeader = 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64');

  const res = await fetch(`https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ To: mobileNumber, Channel: 'sms' }),
  });

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.message || 'Failed to send SMS OTP via Twilio.');
    err.status = res.status;
    throw err;
  }
  return { status: data.status };
}

export async function checkTwilioVerifyOtp(mobileNumber, code) {
  if (!isTwilioVerifyConfigured()) {
    const err = new Error('Twilio Verify is not configured in server/.env.');
    err.status = 503;
    throw err;
  }
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
  const authHeader = 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64');

  const res = await fetch(`https://verify.twilio.com/v2/Services/${serviceSid}/VerificationCheck`, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ To: mobileNumber, Code: String(code).trim() }),
  });

  const data = await res.json();
  if (!res.ok || data.status !== 'approved') {
    const err = new Error(data.message || 'Invalid or expired SMS verification code.');
    err.status = 400;
    throw err;
  }
  return { verified: true, phoneNumber: mobileNumber };
}
