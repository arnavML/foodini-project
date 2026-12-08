// leaderboardSource.js
// -----------------------------------------------------------------------------
// Daily leaderboard + friends, stored in Firestore.
//
// Firestore layout:
//   leaderboards/{dateKey}/scores/{uid} -> { uid, name, photoURL, score, won, flips }
//   profiles/{uid}                      -> { name, photoURL }   (public, so friends can find you)
// -----------------------------------------------------------------------------
import { collection, doc, getDoc, getDocs, setDoc, query, orderBy, limit, where } from "firebase/firestore";
import { db } from "./firebaseApp.js";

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

// Top scores of a day. If onlyUids is given (friends view) we only ask for
// those players. Firestore's "in" filter allows max 30 values.
export function getDailyLeaderboard(dateKey, onlyUids) {
  const scores = collection(db, "leaderboards", dateKey, "scores");
  const q = onlyUids
    ? query(scores, where("uid", "in", onlyUids.slice(0, 30)))
    : query(scores, orderBy("score", "desc"), limit(50));

  function toEntriesACB(snapshot) {
    function dataCB(docSnapshot) {
      return docSnapshot.data();
    }
    function byScoreCB(a, b) {
      return b.score - a.score;
    }
    // (the friends query can't be ordered by Firestore, so we sort here)
    return snapshot.docs.map(dataCB).sort(byScoreCB);
  }
  return getDocs(q).then(toEntriesACB);
}

// Keeps your public profile up to date (called at login).
export function savePublicProfile(user) {
  return setDoc(doc(db, "profiles", user.uid), {
    name: user.displayName || "Anonymous chef",
    photoURL: user.photoURL || null,
  });
}

// Looks up a friend code (= the friend's uid). Resolves to null if unknown.
export function findProfile(uid) {
  function toProfileACB(snapshot) {
    if (!snapshot.exists()) return null;
    return { uid, ...snapshot.data() };
  }
  return getDoc(doc(db, "profiles", uid)).then(toProfileACB);
}
