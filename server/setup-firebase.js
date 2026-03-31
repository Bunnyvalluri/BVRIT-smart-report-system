/**
 * setup-firebase.js
 * Run this script to generate a service account key using the Firebase Admin REST API.
 * 
 * Instructions:
 * 1. Open Firebase Console → Project Settings → Service Accounts
 * 2. Copy the access token from the browser (F12 → Network tab → any firebase request → Authorization header)
 * 3. Run: node setup-firebase.js <ACCESS_TOKEN>
 */

const https = require('https');
const fs    = require('fs');
const path  = require('path');

const PROJECT_ID    = 'smart-productivity-systems';
const SERVICE_EMAIL = 'firebase-adminsdk-fbsvc@smart-productivity-systems.iam.gserviceaccount.com';
const accessToken   = process.argv[2];

if (!accessToken) {
  console.log('\n📖 HOW TO GET YOUR ACCESS TOKEN:');
  console.log('1. Open: https://console.firebase.google.com/project/smart-productivity-systems/settings/serviceaccounts/adminsdk');
  console.log('2. Open DevTools (F12) → Network tab');
  console.log('3. Reload the page');
  console.log('4. Click any request to firebase.googleapis.com');  
  console.log('5. In the request headers, copy the "Authorization: Bearer XXXXX" value (just the long token after "Bearer ")');
  console.log('\nThen run:');
  console.log('  node setup-firebase.js YOUR_TOKEN_HERE\n');
  process.exit(0);
}

console.log('🔑 Generating service account key via IAM API...');

const postData = JSON.stringify({});

const options = {
  hostname: 'iam.googleapis.com',
  path: `/v1/projects/${PROJECT_ID}/serviceAccounts/${SERVICE_EMAIL}/keys`,
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData),
  },
};

const req = https.request(options, (res) => {
  let data = '';
  res.on('data', d => data += d);
  res.on('end', () => {
    if (res.statusCode !== 200) {
      console.error('❌ API Error:', res.statusCode, data);
      return;
    }

    const response = JSON.parse(data);
    // The key is base64-encoded JSON
    const keyJson = Buffer.from(response.privateKeyData, 'base64').toString('utf8');
    const keyObj  = JSON.parse(keyJson);

    // Save the JSON file
    const keyPath = path.join(__dirname, 'config', 'serviceAccountKey.json');
    fs.writeFileSync(keyPath, JSON.stringify(keyObj, null, 2));
    console.log('✅ serviceAccountKey.json saved to:', keyPath);

    // Also update the .env file
    const envPath = path.join(__dirname, '.env');
    const envContent = `PORT=5000
JWT_SECRET=smart_report_jwt_secret_2024
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# ── Firebase ─────────────────────────────────────────────────────────────────
FIREBASE_PROJECT_ID=${keyObj.project_id}
FIREBASE_CLIENT_EMAIL=${keyObj.client_email}
FIREBASE_PRIVATE_KEY="${keyObj.private_key.replace(/\n/g, '\\n')}"
`;
    fs.writeFileSync(envPath, envContent);
    console.log('✅ .env updated with Firebase credentials');
    console.log('\n🚀 Restart your server to use Firestore!');
    console.log('   Press rs in the nodemon terminal, or restart npm run dev\n');
  });
});

req.on('error', e => console.error('❌ Request error:', e));
req.write(postData);
req.end();
