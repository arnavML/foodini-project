// firebasePersistence.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// PERSISTENCE: keeps the model and Firestore in sync (same pattern as the
// lab's firebasePersistence.js).
//
//   Firestore layout:  users/{uid} -> { history, friends, friendLinks, dailyGame, drinkGame, seenHowToPlay }
//                      leaderboards/{dateKey}/scores/{uid} (see leaderboardService.js)
//
// Flow:
//   1. Firebase tells us who logged in (onAuthStateChanged).
//   2. We LISTEN to that user's document (onSnapshot). The first answer fills
//      the model. Later answers come when the player changed something in
//      ANOTHER copy of the app (second tab, phone): this copy then shows the
//      same data, live                                 (persistenceToModel)
//   3. Whenever the saved parts of the model change,
//      a REACTION writes the changed fields back       (modelToPersistence)
//   4. When the model marks a daily score as "to post" (model.scoreToPost),
//      a second REACTION posts it to the leaderboard.
//   5. When my name or my friends change, a third REACTION saves my public
//      profile.
//   6. When the player clicks Login or Log out (model.loginRequest), a fourth
//      REACTION asks Firebase to do it.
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
import { doc, setDoc, onSnapshot } from "firebase/firestore";
import { auth, db } from "./firebaseService.js";
import { savePublicProfile, saveDailyScore } from "./leaderboardService.js";
import { todayKey } from "../model/dateModel.js";

// ----- Converting between model and Firestore -------------------------------
// Firestore can't store "undefined" or MobX proxies, so we copy plain data.
export function modelToPersistence(model) {
  return {
    history: JSON.parse(JSON.stringify(model.history)),
    friends: JSON.parse(JSON.stringify(model.friends)),
    friendLinks: JSON.parse(JSON.stringify(model.friendLinks)),
    dailyGame: model.dailyGame ? JSON.parse(JSON.stringify(model.dailyGame)) : null,
    drinkGame: model.drinkGame ? JSON.parse(JSON.stringify(model.drinkGame)) : null,
    seenHowToPlay: model.seenHowToPlay,
  };
}

// What Firestore gave us, with a default for everything that is missing.
function cleanSavedData(data) {
  const saved = data || {};
  return {
    history: saved.history || [],
    friends: saved.friends || [],
    friendLinks: saved.friendLinks || {},
    // Only restore the daily game if it is from TODAY.
    dailyGame: saved.dailyGame && saved.dailyGame.dateKey === todayKey() ? saved.dailyGame : null,
    drinkGame: saved.drinkGame && saved.drinkGame.dateKey === todayKey() ? saved.drinkGame : null, // (the drink challenge too)
    seenHowToPlay: Boolean(saved.seenHowToPlay),
  };
}

// Puts saved data into the model, through the model's own actions.
export function persistenceToModel(saved, model) {
  if (model.ready) model.syncSavedData(saved); // changed in another tab or device
  else model.restoreSavedData(saved); // just logged in
}

// ----- Reading / writing ------------------------------------------------------
function userDocument(model) {
  return doc(db, "users", model.user.uid);
}

// What Firestore holds right now, as far as we know: { history: "[...]", ... },
// each field as text so it is easy to compare. Two things depend on it:
//   - we only write the fields that changed, so an old tab that flips a card
//     can't overwrite the whole history with its old copy
//   - data that just CAME from Firestore isn't written straight back
let savedFields = {};

// true while we put data from Firestore into the model. Nothing is saved then:
// two copies with a different date (just after midnight, or in another time
// zone) would otherwise keep answering each other's save with their own, forever.
let isReceiving = false;

// The saved fields as texts: { history: "[...]", friends: "[...]", ... }
function toFields(source) {
  const data = modelToPersistence(source); // (the model, or plain saved data with the same fields)
  function toTextCB(name) {
    return [name, JSON.stringify(data[name])];
  }
  return Object.fromEntries(Object.keys(data).map(toTextCB));
}

// Writes the fields that changed since the last save (or the last answer).
export function saveToFirebase(model) {
  if (!model.ready || !model.user) return; // never overwrite before we have read!
  if (isReceiving) return;
  const fields = toFields(model);
  function isChangedCB(name) {
    return fields[name] !== savedFields[name];
  }
  const changed = Object.keys(fields).filter(isChangedCB);
  if (changed.length === 0) return;
  savedFields = fields;
  // mergeFields: replace exactly these fields and leave the others alone
  setDoc(userDocument(model), modelToPersistence(model), { mergeFields: changed }).catch(console.error);
}

// Listens to the player's document. Returns the function that stops listening.
export function watchFirebase(model) {
  function gotDataACB(snapshot) {
    // Skip our own writes that aren't confirmed yet, and answers from the
    // browser's memory while offline: only what the SERVER says counts.
    if (snapshot.metadata.hasPendingWrites || snapshot.metadata.fromCache) return;
    const saved = cleanSavedData(snapshot.data());
    savedFields = toFields(saved);
    isReceiving = true; // changing the model runs the save reaction at once
    persistenceToModel(saved, model);
    isReceiving = false;
    if (!model.ready) model.savedDataReady();
  }
  function readFailedACB(error) {
    console.error(error);
    model.setLoginError("Could not load your saved games: " + error.message);
    signOut(auth); // back to the login screen, where loginError is shown
  }
  return onSnapshot(userDocument(model), { includeMetadataChanges: true }, gotDataACB, readFailedACB);
}

// ----- Connecting everything (called ONCE from main.jsx) --------------------
// watchFunction is MobX's reaction(checkFunction, effectFunction).
export function connectToFirebase(model, watchFunction) {
  let stopWatching = null; // stops the listener of the player who was logged in before
  function authChangedACB(firebaseUser) {
    if (stopWatching) stopWatching();
    stopWatching = null;
    savedFields = {};
    if (firebaseUser) {
      model.loginChanged({
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL,
      });
      stopWatching = watchFirebase(model);
    } else {
      model.loginChanged(null); // also forgets the previous player's data
    }
  }
  onAuthStateChanged(auth, authChangedACB);

  // checkACB lists what we want to save. Returning a NEW array every time
  // means the effect runs whenever any of these values changes.
  function checkACB() {
    const game = model.dailyGame;
    const drink = model.drinkGame;
    return [
      model.ready,
      model.history.length,
      model.friends.length,
      JSON.stringify(model.friendLinks), // (text, so a change inside it counts too)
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
      drink && drink.dateKey, // the drink challenge
      drink && drink.flippedIds.length,
      drink && drink.guesses.length,
      drink && drink.result,
      model.seenHowToPlay,
    ];
  }
  function saveACB() {
    saveToFirebase(model);
  }
  watchFunction(checkACB, saveACB);

  // The public profile: my name, and who I added or removed, so it shows on
  // their side too. Only once the saved friends are known.
  function profileCB() {
    return model.ready && model.user ? JSON.stringify({ user: model.user, friendLinks: model.publicFriendLinks }) : null;
  }
  function saveProfileACB(profile) {
    if (!profile) return;
    const { user, friendLinks } = JSON.parse(profile);
    savePublicProfile(user, friendLinks).catch(console.error);
  }
  watchFunction(profileCB, saveProfileACB);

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

  // Logging in and out. When it worked, authChangedACB above tells the model.
  function loginRequestCB() {
    return model.loginRequest;
  }
  function loginFailedACB(error) {
    // Closing the popup yourself is not worth an error message.
    if (error.code === "auth/popup-closed-by-user" || error.code === "auth/cancelled-popup-request") return;
    model.setLoginError("Login failed: " + (error.code || error.message));
  }
  function loginOrLogoutACB(request) {
    if (request.type === "login") signInWithPopup(auth, new GoogleAuthProvider()).catch(loginFailedACB);
    else signOut(auth).catch(console.error);
  }
  watchFunction(loginRequestCB, loginOrLogoutACB);
}
