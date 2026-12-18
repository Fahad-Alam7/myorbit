import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from './firebase';

const DEMO_AUTH_KEY = 'lifeos_demo_auth_user';
const DEMO_SIGNED_OUT_KEY = 'lifeos_demo_signed_out';

const DEFAULT_DEMO_USER = {
  uid: 'demo-user',
  email: 'aarav@lifeos.app',
  displayName: 'Aarav Sharma',
  isDemo: true,
};

const demoListeners = new Set();

function notifyDemoListeners(user) {
  demoListeners.forEach((cb) => cb(user));
}

/**
 * Generates an isolated UID per email so logging in with a different email
 * never leaks the previous user's local workspace.
 */
function emailToDemoUid(email = '') {
  const normalized = email.trim().toLowerCase();
  if (!normalized || normalized === 'aarav@lifeos.app' || normalized === 'demo@myorbit.app') {
    return 'demo-user';
  }
  return `acct_${normalized.replace(/[^a-z0-9]/g, '_')}`;
}

export function getDemoAuthUser() {
  if (localStorage.getItem(DEMO_SIGNED_OUT_KEY) === 'true') {
    return null;
  }
  const raw = localStorage.getItem(DEMO_AUTH_KEY);
  if (!raw) {
    localStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(DEFAULT_DEMO_USER));
    return DEFAULT_DEMO_USER;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.uid && parsed?.email) {
      parsed.uid = emailToDemoUid(parsed.email);
    }
    return parsed;
  } catch {
    return DEFAULT_DEMO_USER;
  }
}

export function subscribeToAuth(callback) {
  if (isFirebaseConfigured && auth) {
    return onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) {
        callback(null);
      } else {
        callback({
          uid: fbUser.uid,
          email: fbUser.email || '',
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'MyOrbit User',
          photoURL: fbUser.photoURL || '',
          isDemo: false,
        });
      }
    });
  }

  demoListeners.add(callback);
  callback(getDemoAuthUser());
  return () => {
    demoListeners.delete(callback);
  };
}

export async function loginWithEmail(email, password) {
  if (isFirebaseConfigured && auth) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  }

  if (!email || !password || password.length < 4) {
    throw new Error('Please enter a valid email and password (4+ chars).');
  }
  const cleanEmail = email.trim().toLowerCase();
  const uid = emailToDemoUid(cleanEmail);
  const user = {
    uid,
    email: cleanEmail,
    displayName:
      uid === 'demo-user'
        ? 'Aarav Sharma'
        : cleanEmail
            .split('@')[0]
            .replace(/[._-]/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase()),
    isDemo: true,
  };
  localStorage.removeItem(DEMO_SIGNED_OUT_KEY);
  localStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(user));
  notifyDemoListeners(user);
  return user;
}

export async function registerWithEmail(email, password, name) {
  if (isFirebaseConfigured && auth) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await updateProfile(cred.user, { displayName: name });
    }
    return cred.user;
  }

  if (!email || !password || password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  const cleanEmail = email.trim().toLowerCase();
  const uid = emailToDemoUid(cleanEmail);
  const user = {
    uid,
    email: cleanEmail,
    displayName: name?.trim() || cleanEmail.split('@')[0],
    isDemo: true,
  };
  localStorage.removeItem(DEMO_SIGNED_OUT_KEY);
  localStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(user));
  notifyDemoListeners(user);
  return user;
}

export async function loginWithGoogle() {
  if (isFirebaseConfigured && auth && googleProvider) {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  }

  localStorage.removeItem(DEMO_SIGNED_OUT_KEY);
  localStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(DEFAULT_DEMO_USER));
  notifyDemoListeners(DEFAULT_DEMO_USER);
  return DEFAULT_DEMO_USER;
}

export async function sendPasswordReset(email) {
  if (isFirebaseConfigured && auth) {
    await sendPasswordResetEmail(auth, email);
    return;
  }
  if (!email) throw new Error('Enter your email address first.');
}

export async function logout() {
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
    return;
  }
  localStorage.setItem(DEMO_SIGNED_OUT_KEY, 'true');
  notifyDemoListeners(null);
}
