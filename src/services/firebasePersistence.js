// firebasePersistence.js
// -----------------------------------------------------------------------------
// PERSISTENCE: keeps the model and Firestore in sync (same pattern as the
// lab's firebasePersistence.js).
//
//   Firestore layout:  users/{uid} -> { history, friends, dailyGame, seenHowToPlay }
//                      leaderboards/{dateKey}/scores/{uid} (see leaderboardService.js)
//
// Flow:
//   1. Firebase tells us who logged in (onAuthStateChanged).
//   2. We READ that user's document into the model     (persistenceToModel)
//   3. Whenever the saved parts of the model change,
//      a REACTION writes them back                     (modelToPersistence)
//   4. When the model marks a daily score as "to post" (model.scoreToPost),
//      a second REACTION posts it to the leaderboard.
//
// So the model never calls Firestore: persistence is a SIDE EFFECT that runs
// because the model changed. And this file never changes the model's state
// directly: it calls the model's actions (loginChanged, restoreSavedData...),
// because enforceActions is on (main.jsx).
//
// The "ready" flag stops us from saving an EMPTY model on top of the real
// data while it is still being read.
// -----------------------------------------------------------------------------
import { onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "./firebaseService.js";
import { savePublicProfile, saveDailyScore } from "./leaderboardService.js";
import { todayKey } from "../model/dateModel.js";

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
    seenHowToPlay: model.seenHowToPlay,
  };
}

export function persistenceToModel(data, model) {
  const saved = data || {};
  model.restoreSavedData({
    history: saved.history || [],
    friends: saved.friends || [],
    // Only restore the daily game if it is from TODAY.
    dailyGame: saved.dailyGame && saved.dailyGame.dateKey === todayKey() ? saved.dailyGame : null,
    seenHowToPlay: Boolean(saved.seenHowToPlay),
  });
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
  function gotDataACB(snapshot) {
    persistenceToModel(snapshot.data(), model);
    model.savedDataReady();
  }
  function readFailedACB(error) {
    console.error(error);
    model.setLoginError("Could not load your saved games: " + error.message);
    signOut(auth); // back to the login screen, where loginError is shown
  }
  return getDoc(userDocument(model)).then(gotDataACB).catch(readFailedACB);
}

// ----- Connecting everything (called ONCE from main.jsx) --------------------
// watchFunction is MobX's reaction(checkFunction, effectFunction).
export function connectToFirebase(model, watchFunction) {
  function authChangedACB(firebaseUser) {
    if (firebaseUser) {
      model.loginChanged({
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL,
      });
      savePublicProfile(model.user).catch(console.error);
      readFromFirebase(model);
    } else {
      model.loginChanged(null); // also forgets the previous player's data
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
      game && (game.spinRewardIds || []).length, // daily-bonus draws (their bonus changes with them)
      game && game.mysteryRewardId, // the mystery tile's prize
      game && game.priceBonusCount, // a new price prize
      game && game.priceBonuses && game.priceBonuses.length, // price prizes left (one goes when its card is flipped)
      game && game.bonusMoney, // the spin, or the developer menu's "add money"
      game && game.guessEffects && game.guessEffects.length, // shields and curses
      model.seenHowToPlay,
    ];
  }
  function saveACB() {
    saveToFirebase(model);
  }
  watchFunction(checkACB, saveACB);

  // Posting a finished daily game's score. The model only sets
  // model.scoreToPost; this reaction sees it and writes it to Firestore.
  function scoreToPostCB() {
    return model.scoreToPost;
  }
  function postScoreACB(entry) {
    if (!entry || !model.user) return;
    function postedACB() {
      model.scorePosted();
    }
    saveDailyScore(entry.dateKey, model.user, entry).then(postedACB).catch(console.error);
  }
  watchFunction(scoreToPostCB, postScoreACB);
}
