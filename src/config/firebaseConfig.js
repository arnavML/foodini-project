// firebaseConfig.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// Settings of OUR Firebase project (foodini-eeea6).
// From: Firebase console -> Project settings -> Your apps -> Web app -> Config.
//
// These values are NOT secret: every Firebase web app sends them to the
// browser anyway. What protects the data is firestore.rules (who may read and
// write what) and the list of authorized domains for login.
// The real secret (the Spoonacular key) is NOT here: it lives on the server,
// see functions/api/spoonacular/[[path]].js.
// -----------------------------------------------------------------------------
export const firebaseConfig = {
  apiKey: "AIzaSyBDIKfxQQyELMJIVI3KM7VKoPxSYtmxp9o",
  authDomain: "foodini-eeea6.firebaseapp.com",
  projectId: "foodini-eeea6",
  storageBucket: "foodini-eeea6.firebasestorage.app",
  messagingSenderId: "185648458126",
  appId: "1:185648458126:web:e8beeb260cdb2c7e8edcdf",
};
