// firebaseService.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// Starts Firebase ONCE and shares the two services we use:
//   auth -> who is logged in (Google sign-in)
//   db   -> Firestore, our online database
// Other files import { auth, db } from here.
// -----------------------------------------------------------------------------
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { firebaseConfig } from "../config/firebaseConfig.js";

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
