const admin = require('firebase-admin');
const path  = require('path');
require('dotenv').config();

// ── Detect credentials ────────────────────────────────────────────────────────
const hasEnvKey  = !!(process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL);
const keyFilePath = path.join(__dirname, 'serviceAccountKey.json');
const hasKeyFile  = (() => { try { require('fs').accessSync(keyFilePath); return true; } catch { return false; } })();
const IS_DEV_MODE = !hasEnvKey && !hasKeyFile && !process.env.GOOGLE_APPLICATION_CREDENTIALS;

let db;
let adminInstance;

if (IS_DEV_MODE) {
  // ── DEV MODE: local JSON file store — no Firebase needed ──────────────────
  console.warn('⚠️  No Firebase credentials found. Running in DEV MODE with local file store.');
  console.log('📁  Dev data stored in ./data/dev-db.json');
  const { devDb } = require('./devDb');
  db = devDb;
  adminInstance = {
    auth: () => ({
      verifyIdToken: async () => { throw new Error('Firebase Auth not available in DEV mode.'); },
    }),
  };
} else {
  // ── PRODUCTION MODE: real Firebase Admin SDK + Firestore ──────────────────
  try {
    let credential;

    if (hasEnvKey) {
      // From environment variables
      credential = admin.credential.cert({
        projectId:   process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey:  process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      });
      console.log('🔑 Firebase: using credentials from environment variables');
    } else if (hasKeyFile) {
      // From local serviceAccountKey.json file
      const serviceAccount = require('./serviceAccountKey.json');
      console.log('Firebase Private Key Length:', serviceAccount.private_key ? serviceAccount.private_key.length : 'none');
      credential = admin.credential.cert(serviceAccount);
      console.log('🔑 Firebase: using credentials from serviceAccountKey.json');
    } else {
      // Application Default Credentials
      credential = admin.credential.applicationDefault();
      console.log('🔑 Firebase: using Application Default Credentials');
    }

    // Prevent duplicate initialization
    if (!admin.apps.length) {
      admin.initializeApp({
        credential,
        projectId: process.env.FIREBASE_PROJECT_ID || 'smart-productivity-systems',
      });
    }

    console.log('🔥 Firebase Admin initialized — Project: smart-productivity-systems');
    adminInstance = admin;
    db            = admin.firestore();
    db.settings({ ignoreUndefinedProperties: true });

  } catch (error) {
    if (!/already exists/i.test(error.message)) {
      console.error('❌ Firebase Admin Initialization Error:', error.message);
      // Fall back to dev mode if init fails
      console.warn('⚠️  Falling back to DEV MODE due to Firebase init failure.');
      const { devDb } = require('./devDb');
      db = devDb;
      adminInstance = {
        auth: () => ({
          verifyIdToken: async () => { throw new Error('Firebase Auth not available.'); },
        }),
      };
    } else {
      adminInstance = admin;
      db = admin.firestore();
      db.settings({ ignoreUndefinedProperties: true });
    }
  }
}

module.exports = { admin: adminInstance, db };
