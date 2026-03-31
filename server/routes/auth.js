const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { admin, db } = require('../config/firebase');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
const IS_DEV = process.env.NODE_ENV !== 'production';

// ── Helper: generate a signed JWT for dev users ─────────────────────
const signToken = (user) =>
  jwt.sign({ uid: user.uid, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

// ── Helper: read/create a user document in Firestore ─────────────────
const upsertUser = async ({ uid, email, displayName, photoURL }) => {
  const userRef = db.collection('users').doc(uid);
  const doc = await userRef.get();

  if (doc.exists) {
    const updates = { lastLoginAt: new Date().toISOString() };
    if (!doc.data().displayName && displayName) updates.displayName = displayName;
    if (!doc.data().photoURL && photoURL) updates.photoURL = photoURL;
    await userRef.update(updates);
    return doc.data();
  }

  // First user auto-becomes admin
  const usersSnapshot = await db.collection('users').limit(1).get();
  const role = usersSnapshot.empty ? 'admin' : 'faculty';

  const newUser = {
    uid,
    email,
    displayName: displayName || email.split('@')[0],
    photoURL: photoURL || '',
    role,
    isActive: true,
    department: 'General',
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  };
  await userRef.set(newUser);
  return newUser;
};

// ── POST /api/auth/register ──────────────────────────────────────────
// Called by client after Firebase auth; syncs user to Firestore.
// Also used directly in dev mode (no Firebase token required when FIREBASE_PRIVATE_KEY absent).
router.post('/register', async (req, res, next) => {
  try {
    const { uid, email, displayName, photoURL } = req.body;

    if (!uid || !email) {
      return res.status(400).json({ success: false, message: 'uid and email are required' });
    }

    const dbUser = await upsertUser({ uid, email, displayName, photoURL });

    res.json({
      success: true,
      user: {
        uid: dbUser.uid,
        email: dbUser.email,
        displayName: dbUser.displayName,
        role: dbUser.role,
        photoURL: dbUser.photoURL,
        department: dbUser.department,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/auth/verify ────────────────────────────────────────────
// Firebase-token-verified sync (used when Firebase Admin is configured).
router.post('/verify', async (req, res, next) => {
  try {
    const { uid, email, displayName, photoURL } = req.user; // set by verifyFirebaseToken middleware
    const dbUser = await upsertUser({ uid, email, displayName, photoURL });

    res.json({
      success: true,
      user: {
        uid,
        email: dbUser.email,
        displayName: dbUser.displayName,
        role: dbUser.role,
        photoURL: dbUser.photoURL,
        department: dbUser.department,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/auth/dev-login ─────────────────────────────────────────
// JWT-only login for local development (no Firebase required).
router.post('/dev-login', async (req, res, next) => {
  try {
    if (!IS_DEV) {
      return res.status(403).json({ success: false, message: 'Dev login disabled in production.' });
    }

    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password required.' });
    }

    // Look up user in Firestore by email
    const snapshot = await db.collection('users').where('email', '==', email).limit(1).get();

    if (snapshot.empty) {
      return res.status(401).json({ success: false, message: 'User not found. Use Seed Admin first.' });
    }

    const userDoc = snapshot.docs[0];
    const userData = userDoc.data();

    // If user has passwordHash, verify it; otherwise (seeded users) allow any password in dev
    if (userData.passwordHash) {
      const ok = await bcrypt.compare(password, userData.passwordHash);
      if (!ok) return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const user = {
      uid: userData.uid,
      email: userData.email,
      displayName: userData.displayName,
      role: userData.role,
      photoURL: userData.photoURL || '',
      department: userData.department || 'General',
    };

    const token = signToken(user);
    res.json({ success: true, token, user });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/auth/me ─────────────────────────────────────────────────
// Validate stored JWT and return current user.
router.get('/me', async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided.' });
    }

    const token = authHeader.split('Bearer ')[1];

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: 'Token expired or invalid.' });
    }

    // Refresh user from Firestore
    const doc = await db.collection('users').doc(decoded.uid).get();
    if (!doc.exists) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const u = doc.data();
    res.json({
      success: true,
      user: {
        uid: u.uid,
        email: u.email,
        displayName: u.displayName,
        role: u.role,
        photoURL: u.photoURL || '',
        department: u.department || 'General',
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/auth/seed-admin ─────────────────────────────────────────
// Creates a local admin user and returns a JWT so the client can log in immediately.
router.post('/seed-admin', async (req, res, next) => {
  try {
    if (!IS_DEV) {
      return res.status(403).json({ success: false, message: 'Seed disabled in production.' });
    }

    const { email } = req.body;
    const targetEmail = email || 'admin@institution.edu';

    let userDoc;

    // Check if user already exists
    const existing = await db.collection('users').where('email', '==', targetEmail).limit(1).get();

    if (!existing.empty) {
      // Upgrade to admin
      await existing.docs[0].ref.update({ role: 'admin' });
      userDoc = { ...existing.docs[0].data(), role: 'admin' };
    } else {
      // Create a fresh admin user
      const uid = `dev_admin_${Date.now()}`;
      const newUser = {
        uid,
        email: targetEmail,
        displayName: 'Admin',
        photoURL: '',
        role: 'admin',
        isActive: true,
        department: 'General',
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      };
      await db.collection('users').doc(uid).set(newUser);
      userDoc = newUser;
    }

    const user = {
      uid: userDoc.uid,
      email: userDoc.email,
      displayName: userDoc.displayName,
      role: userDoc.role,
      photoURL: userDoc.photoURL || '',
      department: userDoc.department || 'General',
    };

    const token = signToken(user);
    res.json({ success: true, token, user, message: `Admin ready: ${targetEmail}` });
  } catch (err) {
    next(err);
  }
});

// ── PUT /api/auth/profile ─────────────────────────────────────────────
router.put('/profile', async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let uid;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split('Bearer ')[1];
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        uid = decoded.uid;
      } catch {
        // Try Firebase token
        try {
          const decoded = await admin.auth().verifyIdToken(token);
          uid = decoded.uid;
        } catch {
          return res.status(401).json({ success: false, message: 'Invalid token.' });
        }
      }
    } else {
      return res.status(401).json({ success: false, message: 'No token provided.' });
    }

    const { displayName, department, preferences } = req.body;
    const updates = { updatedAt: new Date().toISOString() };
    if (displayName) updates.displayName = displayName;
    if (department) updates.department = department;
    if (preferences) updates.preferences = preferences;

    await db.collection('users').doc(uid).update(updates);
    res.json({ success: true, message: 'Profile updated' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
