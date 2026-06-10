const admin = require('firebase-admin');

if (!admin.apps.length) {
  try {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    // Replace escaped newlines so the private key is valid
    const privateKey = process.env.FIREBASE_PRIVATE_KEY 
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') 
      : undefined;

    if (projectId && clientEmail && privateKey) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey
        })
      });
      console.log("Firebase Admin initialized successfully.");
    } else {
      console.warn("Firebase credentials missing in environment variables.");
    }
  } catch (error) {
    console.error("Firebase Admin initialization error", error.stack);
  }
}

module.exports = admin;
