import { initializeApp, getApps } from 'firebase/app';
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
};

let activeRecaptchaVerifier = null;

export function isFirebaseClientConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

function getFirebaseAuthInstance() {
  if (!isFirebaseClientConfigured()) {
    const missing = [
      !firebaseConfig.apiKey && 'VITE_FIREBASE_API_KEY',
      !firebaseConfig.authDomain && 'VITE_FIREBASE_AUTH_DOMAIN',
      !firebaseConfig.projectId && 'VITE_FIREBASE_PROJECT_ID',
      !firebaseConfig.appId && 'VITE_FIREBASE_APP_ID',
    ].filter(Boolean);

    throw new Error(
      `Firebase Phone Authentication is missing: ${missing.join(', ')} in client/.env.`
    );
  }
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  auth.useDeviceLanguage();
  return auth;
}

export function formatFirebaseError(err, fallback = 'SMS verification failed. Please try again.') {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-phone-number':
      return 'Invalid mobile number. Please enter a valid 10-digit +91 Indian mobile number.';
    case 'auth/missing-phone-number':
      return 'Mobile number is required.';
    case 'auth/operation-not-allowed':
      return 'Phone Sign-In provider is not enabled in Firebase Console (Authentication → Sign-in method → Phone).';
    case 'auth/invalid-verification-code':
      return 'Incorrect 6-digit OTP. Please check your SMS and try again.';
    case 'auth/code-expired':
    case 'auth/session-expired':
      return 'This OTP has expired. Please click Resend OTP to request a new code.';
    case 'auth/too-many-requests':
      return 'Too many OTP requests. Please wait a few minutes before trying again.';
    case 'auth/quota-exceeded':
      return 'SMS quota exceeded for this Firebase project. Please try again later.';
    case 'auth/unauthorized-domain':
      return `Hostname "${window.location.hostname}" is not in Firebase Authorized Domains (Authentication → Settings → Authorized domains).`;
    case 'auth/captcha-check-failed':
    case 'auth/invalid-app-credential':
    case 'auth/missing-app-credential':
    case 'auth/app-not-authorized':
      return 'reCAPTCHA verification failed. Verify your Firebase API key, App Check/API restrictions, and Authorized Domains.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase SMS service. Check your internet connection or ad-blocker.';
    default:
      return err?.response?.data?.message || err?.message || fallback;
  }
}

export function clearRecaptcha(verifier) {
  const target = verifier || activeRecaptchaVerifier;
  try {
    target?.clear?.();
  } catch {
    // ignore cleanup error
  }
  if (!verifier || verifier === activeRecaptchaVerifier) {
    activeRecaptchaVerifier = null;
  }
}

export async function sendFirebasePhoneOtp(phoneNumber, containerId) {
  if (window.location.hostname === '127.0.0.1') {
    throw new Error(
      'Open the app at http://localhost:5173/ (not 127.0.0.1) so the hostname matches Firebase Authorized Domains.'
    );
  }
  const auth = getFirebaseAuthInstance();
  const hostEl = document.getElementById(containerId);
  if (!hostEl) {
    throw new Error(`reCAPTCHA mount container "#${containerId}" is not mounted in the DOM.`);
  }

  // Always destroy any previous RecaptchaVerifier instance to prevent duplicate verifiers
  clearRecaptcha(activeRecaptchaVerifier);
  hostEl.innerHTML = '';

  const mountNode = document.createElement('div');
  mountNode.id = `${containerId}-widget-${Date.now()}`;
  hostEl.appendChild(mountNode);

  const recaptchaVerifier = new RecaptchaVerifier(auth, mountNode.id, {
    size: 'invisible',
    'expired-callback': () => {
      clearRecaptcha(recaptchaVerifier);
    },
  });
  activeRecaptchaVerifier = recaptchaVerifier;

  try {
    await recaptchaVerifier.render();
    const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
    return { confirmationResult, recaptchaVerifier };
  } catch (err) {
    clearRecaptcha(recaptchaVerifier);
    throw err;
  }
}

export async function confirmFirebasePhoneOtp(confirmationResult, code) {
  if (!confirmationResult) {
    throw new Error('OTP session expired. Please click Resend OTP.');
  }
  const credential = await confirmationResult.confirm(String(code).trim());
  const idToken = await credential.user.getIdToken(true);
  try {
    const auth = getFirebaseAuthInstance();
    await signOut(auth);
  } catch {
    // non-fatal
  }
  return idToken;
}
