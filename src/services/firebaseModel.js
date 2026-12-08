// firebaseModel.js
// -----------------------------------------------------------------------------
// PERSISTENCE: keeps the model and Firestore in sync (same pattern as the
// lab's firebaseModel.js).
//
//   Firestore layout:  users/{uid} -> { history, friends, dailyGame, freeFetches }
//
// Flow:
//   1. Firebase tells us who logged in (onAuthStateChanged).
//   2. We READ that user's document into the model     (persistenceToModel)
//   3. Whenever the saved parts of the model change,
//      we WRITE them back                              (modelToPersistence)
//
// The "ready" flag stops us from saving an EMPTY model on top of the real
// data while it is still being read.
// -----------------------------------------------------------------------------
import { onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "./firebaseApp.js";
import { savePublicProfile } from "./leaderboardSource.js";
import { todayKey } from "../model/dateUtils.js";

// ----- Login / logout (called from the presenters' event handlers) ----------
export function loginWithGoogle() {
  return signInWithPopup(auth, new GoogleAuthProvider());
}
export function logout() {
  return signOut(auth);
}

// ----- Converting between model and Firestore -------------------------------
// Firestore can't store "undefined" or MobX proxies, so we copy plain data.
export function modelToPersistence(model) {
  return {
    history: JSON.parse(JSON.stringify(model.history)),
    friends: JSON.parse(JSON.stringify(model.friends)),
    dailyGame: model.dailyGame ? JSON.parse(JSON.stringify(model.dailyGame)) : null,
    freeFetches: { ...model.freeFetches },
    seenHowToPlay: model.seenHowToPlay,
  };
}

export function persistenceToModel(data, model) {
  const saved = data || {};
  model.history = saved.history || [];
  model.friends = saved.friends || [];
  // Only restore the daily game if it is from TODAY.
  model.dailyGame = saved.dailyGame && saved.dailyGame.dateKey === todayKey() ? saved.dailyGame : null;
  model.freeFetches = saved.freeFetches || { dateKey: "", count: 0 };
  model.seenHowToPlay = Boolean(saved.seenHowToPlay);
}

// ----- Reading / writing ------------------------------------------------------
function userDocument(model) {
  return doc(db, "users", model.user.uid);
}

export function saveToFirebase(model) {
  if (!model.ready || !model.user) return; // never overwrite before we have read!
  setDoc(userDocument(model), modelToPersistence(model), { merge: true }).catch(console.error);
}

export function readFromFirebase(model) {
  model.ready = false;
  function gotDataACB(snapshot) {
    persistenceToModel(snapshot.data(), model);
    model.ready = true;
    if (!model.seenHowToPlay) model.openHowToPlay(); // first visit: explain the game
    model.startDailyGame(); // now we know if today's game was already started
    model.loadDishNames(); // names for the guess box (from Firestore, no API cost)
  }
  function readFailedACB(error) {
    console.error(error);
    model.loginError = "Could not load your saved games: " + error.message;
    signOut(auth); // back to the login screen, where loginError is shown
  }
  return getDoc(userDocument(model)).then(gotDataACB).catch(readFailedACB);
}

// ----- Connecting everything (called ONCE from main.jsx) --------------------
// watchFunction is MobX's reaction(checkFunction, effectFunction).
export function connectToFirebase(model, watchFunction) {
  function authChangedACB(firebaseUser) {
    model.authChecked = true;
    if (firebaseUser) {
      model.user = {
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL,
      };
      savePublicProfile(model.user).catch(console.error);
      readFromFirebase(model);
    } else {
      model.user = null;
      model.ready = false;
      persistenceToModel(null, model); // forget the previous user's data
    }
  }
  onAuthStateChanged(auth, authChangedACB);

  // checkACB lists what we want to save. Returning a NEW array every time
  // means the effect runs whenever any of these values changes.
  function checkACB() {
    const game = model.dailyGame;
    return [
      model.ready,
      model.history.length,
      model.friends.length,
      game && game.dateKey,
      game && game.flippedIds.length,
      game && game.guesses.length,
      game && game.gaveUp,
      model.freeFetches.count,
      model.seenHowToPlay,
    ];
  }
  function saveACB() {
    saveToFirebase(model);
  }
  watchFunction(checkACB, saveACB);
}
