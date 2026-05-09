const admin = require('firebase-admin');

// Firebase Admin SDK is initialized once here and shared across the app.
// The service account JSON is stored as a stringified env variable for easy
// deployment on platforms like Render (no file system access needed).

let serviceAccount;
try {
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
} catch (e) {
  throw new Error(
    'FIREBASE_SERVICE_ACCOUNT env variable is missing or not valid JSON. ' +
      'Paste the contents of your Firebase service account JSON file as a single-line string.'
  );
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

module.exports = { admin, db };
