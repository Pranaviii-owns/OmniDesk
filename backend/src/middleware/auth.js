import { verifyFirebaseIdToken } from '../config/firebase.js';
import { User } from '../models/index.js';

/**
 * Verifies the Firebase ID token from Authorization: Bearer <token>.
 * Attaches req.auth = { firebaseUid, email, name } and req.user (MongoDB doc if present).
 */
export async function requireFirebaseAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Missing authentication token.' });
    }

    const decoded = await verifyFirebaseIdToken(token);
    req.auth = {
      firebaseUid: decoded.uid,
      email: (decoded.email || '').toLowerCase(),
      name: decoded.name || '',
    };

    req.user = await User.findOne({ firebaseUid: decoded.uid });
    return next();
  } catch (err) {
    if (err.statusCode === 503) {
      return res.status(503).json({ error: err.message });
    }
    const code = err.code || '';
    if (code === 'auth/id-token-expired' || code === 'auth/id-token-revoked') {
      return res.status(401).json({
        error: 'Your session has expired. Please log in again.',
        code: 'TOKEN_EXPIRED',
      });
    }
    return res.status(401).json({
      error: 'Invalid authentication token. Please log in again.',
      code: 'TOKEN_INVALID',
    });
  }
}

/**
 * Requires both a valid Firebase token AND an existing MongoDB User profile.
 */
export async function requireUser(req, res, next) {
  await requireFirebaseAuth(req, res, () => {
    if (!req.user) {
      // Auto-provision minimal profile if Firebase user verified successfully but profile missing
      User.findOneAndUpdate(
        { firebaseUid: req.auth.firebaseUid },
        {
          $setOnInsert: {
            firebaseUid: req.auth.firebaseUid,
            email: req.auth.email || `${req.auth.firebaseUid}@unknown.local`,
            fullName: req.auth.name || (req.auth.email ? req.auth.email.split('@')[0] : 'OmniAI User'),
            preferredLanguage: 'English',
          },
        },
        { upsert: true, new: true }
      )
        .then((user) => {
          req.user = user;
          next();
        })
        .catch(next);
      return;
    }
    next();
  });
}
