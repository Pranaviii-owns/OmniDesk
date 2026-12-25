import fs from 'node:fs';
import admin from 'firebase-admin';
import { env } from './env.js';

let initialized = false;
let customVerifier = null;

/**
 * Allows automated tests to inject a token verifier without adding any production auth bypass.
 */
export function _setTestTokenVerifier(verifierFn) {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Test verifier injection is only permitted when NODE_ENV=test.');
  }
  customVerifier = verifierFn;
}

export function initFirebaseAdmin() {
  if (admin.apps.length > 0) {
    initialized = true;
    return true;
  }

  try {
    if (env.firebase.serviceAccountPath && fs.existsSync(env.firebase.serviceAccountPath)) {
      const raw = JSON.parse(fs.readFileSync(env.firebase.serviceAccountPath, 'utf8'));
      admin.initializeApp({
        credential: admin.credential.cert(raw),
      });
      initialized = true;
      console.log('[auth] Firebase Admin initialized from service account file.');
      return true;
    }

    if (
      env.firebase.projectId &&
      env.firebase.clientEmail &&
      env.firebase.privateKey &&
      !env.firebase.privateKey.includes('YOUR_KEY')
    ) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: env.firebase.projectId,
          clientEmail: env.firebase.clientEmail,
          privateKey: env.firebase.privateKey,
        }),
      });
      initialized = true;
      console.log('[auth] Firebase Admin initialized from environment variables.');
      return true;
    }

    console.warn(
      '[auth] Firebase Admin credentials are not configured. Protected endpoints will return 503 until configured.'
    );
    return false;
  } catch (err) {
    console.error('[auth] Failed to initialize Firebase Admin:', err.message);
    return false;
  }
}

export function isFirebaseReady() {
  return initialized || customVerifier !== null;
}

export async function verifyFirebaseIdToken(idToken) {
  if (customVerifier) {
    return customVerifier(idToken);
  }
  if (!initialized) {
    const err = new Error(
      'Firebase Authentication is not configured on the server. Please configure Firebase Admin credentials in backend/.env.'
    );
    err.statusCode = 503;
    throw err;
  }
  return admin.auth().verifyIdToken(idToken, true);
}

export async function deleteFirebaseUser(firebaseUid) {
  if (!initialized) return;
  try {
    await admin.auth().deleteUser(firebaseUid);
  } catch (err) {
    if (err.code !== 'auth/user-not-found') {
      throw err;
    }
  }
}
