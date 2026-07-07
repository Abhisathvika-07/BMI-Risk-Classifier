const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const {
  FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY,
  FIRESTORE_COLLECTION
} = process.env;

const collectionName = FIRESTORE_COLLECTION || 'patients';
const localDataPath = path.resolve(__dirname, '../../data/localPatients.json');
let firestore = null;
let mode = 'local';

const hasValidFirebaseConfig = [FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY].every(
  (value) => value && !value.toLowerCase().includes('your-') && !value.includes('YOUR_')
);

if (hasValidFirebaseConfig) {
  const serviceAccount = {
    project_id: FIREBASE_PROJECT_ID,
    client_email: FIREBASE_CLIENT_EMAIL,
    private_key: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
  };

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });

  firestore = admin.firestore();
  mode = 'firebase';
} else {
  const folder = path.dirname(localDataPath);
  if (!fs.existsSync(folder)) {
    fs.mkdirSync(folder, { recursive: true });
  }
  if (!fs.existsSync(localDataPath)) {
    fs.writeFileSync(localDataPath, JSON.stringify({ [collectionName]: [] }, null, 2));
  }
  console.warn('Firebase credentials are incomplete. Backend is using local JSON fallback storage.');
}

module.exports = { firestore, mode, collectionName, localDataPath };
