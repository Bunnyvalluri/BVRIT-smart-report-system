const { admin, db } = require('../config/firebase');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

/**
 * Middleware: verify either a Firebase ID token OR a dev JWT.
 * Sets req.user = { uid, email, role, ... }
 */
const verifyFirebaseToken = async (req, res, next) => {
  // ── BYPASS FOR DEVELOPMENT ────────────────────────────────────────────────
  // If we're in dev mode and don't care about real auth, just set a dummy user.
  if (process.env.NODE_ENV === 'development' || !process.env.FIREBASE_PRIVATE_KEY) {
    req.user = {
      uid: 'dev-user-01',
      email: 'admin@institution.edu',
      role: 'admin',
      displayName: 'Development Admin',
    };
    return next();
  }

  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No valid token provided' });
    }

    const token = authHeader.split('Bearer ')[1];

    // 1. Try Dev JWT first (fast, no network call)
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      // Refresh role from Firestore in case it changed
      const doc = await db.collection('users').doc(decoded.uid).get();
      req.user = {
        uid: decoded.uid,
        email: decoded.email,
        role: doc.exists ? doc.data().role : (decoded.role || 'faculty'),
        displayName: doc.exists ? doc.data().displayName : decoded.displayName,
      };
      return next();
    } catch (jwtErr) {
      // Not a dev JWT — try Firebase token
    }

    // 2. Try Firebase Admin token verification
    try {
      const decodedToken = await admin.auth().verifyIdToken(token);
      req.user = decodedToken;

      const doc = await db.collection('users').doc(req.user.uid).get();
      req.user.role = doc.exists ? doc.data().role : 'faculty';
      return next();
    } catch (firebaseErr) {
      console.error('Firebase Auth Error:', firebaseErr.message);
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token',
        error: firebaseErr.message,
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error during authentication' });
  }
};

/**
 * Middleware factory: restrict route to specific roles.
 * Must be used after verifyFirebaseToken (or any middleware that sets req.user).
 * Usage: router.post('/...', verifyFirebaseToken, requireRole(['admin']), handler)
 *
 * For routes that currently use requireRole WITHOUT verifyFirebaseToken,
 * this now calls verifyFirebaseToken first automatically.
 */
const requireRole = (roles) => {
  return [
    verifyFirebaseToken, // auto-inject auth so routes don't need to list it separately
    (req, res, next) => {
      if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: `Forbidden. Required roles: ${roles.join(', ')}`,
        });
      }
      next();
    },
  ];
};

module.exports = {
  verifyFirebaseToken,
  requireRole,
};
