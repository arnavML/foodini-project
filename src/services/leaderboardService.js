// leaderboardService.js
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// Daily leaderboard + friends, stored in Firestore.
//
// Firestore layout:
//   leaderboards/{dateKey}/scores/{uid} -> { uid, name, photoURL, score, won, flips }
//   profiles/{uid}                      -> { name, photoURL, friendLinks, linkedUids }
//       (public, so friends can find you and see that you added them; linkedUids
//       = the keys of friendLinks as a list, because Firestore can search in lists)
// -----------------------------------------------------------------------------
import { collection, doc, getDoc, setDoc, query, orderBy, limit, where, onSnapshot } from "firebase/firestore";
import { db } from "./firebaseService.js";

// Called once when a daily game ends.
export function saveDailyScore(dateKey, user, result) {
  const scoreRef = doc(db, "leaderboards", dateKey, "scores", user.uid);
  return setDoc(scoreRef, {
    uid: user.uid,
    name: user.displayName || "Anonymous chef",
    photoURL: user.photoURL || null,
    score: result.score,
    won: result.won,
    flips: result.flips,
  });
}

// LIVE top scores of a day: Firestore's onSnapshot calls onEntries right away
// and then again every time a score is added (by anyone), so the leaderboard
// updates by itself while it is open. If onlyUids is given (friends) we only
// ask for those players; Firestore's "in" filter allows max 30 values.
// Returns a function that stops listening.
export function watchDailyLeaderboard(dateKey, onlyUids, onEntries, onError) {
  const scores = collection(db, "leaderboards", dateKey, "scores");
  const q = onlyUids
    ? query(scores, where("uid", "in", onlyUids.slice(0, 30)))
    : query(scores, orderBy("score", "desc"), limit(50));

  function dataCB(docSnapshot) {
    return docSnapshot.data();
  }
  function byScoreCB(a, b) {
    return b.score - a.score;
  }
  function snapshotACB(snapshot) {
    // (the friends query can't be ordered by Firestore, so we sort here)
    onEntries(snapshot.docs.map(dataCB).sort(byScoreCB));
  }
  return onSnapshot(q, snapshotACB, onError);
}

// Keeps your public profile up to date (at login, and when your friends change).
export function savePublicProfile(user, friendLinks) {
  return setDoc(doc(db, "profiles", user.uid), {
    name: user.displayName || "Anonymous chef",
    photoURL: user.photoURL || null,
    friendLinks,
    linkedUids: Object.keys(friendLinks),
  });
}

// LIVE: every player who added or removed this player. Returns a function that
// stops listening.
export function watchFriendLinks(uid, onProfiles, onError) {
  function toProfileCB(docSnapshot) {
    return { uid: docSnapshot.id, ...docSnapshot.data() };
  }
  function snapshotACB(snapshot) {
    onProfiles(snapshot.docs.map(toProfileCB));
  }
  return onSnapshot(query(collection(db, "profiles"), where("linkedUids", "array-contains", uid)), snapshotACB, onError);
}

// Looks up a friend code (= the friend's uid). Resolves to null if unknown.
export function findProfile(uid) {
  function toProfileACB(snapshot) {
    if (!snapshot.exists()) return null;
    return { uid, ...snapshot.data() };
  }
  return getDoc(doc(db, "profiles", uid)).then(toProfileACB);
}
