// leaderboardPresenter.jsx
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// PRESENTER for the leaderboard page: LeaderboardView + FriendsView, placed
// side by side by LeaderboardPageView.
// The leaderboard and the friends' scores are LIVE: a reaction in
// loadingService.js listens to Firestore (again when the scope / friends / date
// change), and the model updates them when a score comes in.
// An invite link (#/leaderboard?add=<friend code>) adds that friend when it
// is opened, then the link's ?add= is removed.
// -----------------------------------------------------------------------------
import { useEffect } from "react";
import { observer } from "mobx-react-lite";
import { useSearchParams } from "react-router-dom";
import { LeaderboardView } from "../views/leaderboardView.jsx";
import { FriendsView } from "../views/friendsView.jsx";
import { Loading } from "./loadingPresenter.jsx";
import { loadErrorText } from "../model/loadErrorModel.js";
import { LeaderboardPageView } from "../views/leaderboardPageView.jsx";
import { formatMoney, formatDay } from "../model/formatModel.js";
import { useCopyToClipboard } from "./useCopyToClipboardPresenter.js";

// "Julia Child" -> "J" (for the little avatar squares)
function initialOf(name) {
  return (name || "?").trim().charAt(0) || "?";
}

export const Leaderboard = observer(function LeaderboardRender(props) {
  const model = props.model;
  const [codeCopied, copyCode] = useCopyToClipboard();
  const [linkCopied, copyLink] = useCopyToClipboard();
  const [searchParams, setSearchParams] = useSearchParams();
  const inviteCode = searchParams.get("add");

  // Opened from an invite link: add that friend once, then clean the URL.
  function inviteLinkACB() {
    if (!inviteCode || !model.ready) return;
    if (inviteCode !== model.user.uid) model.addFriend(inviteCode);
    setSearchParams({}, { replace: true });
  }
  useEffect(inviteLinkACB, [inviteCode, model.ready]);

  // ----- leaderboard -----
  const board = model.leaderboardPromiseState;
  const loadingContent = board.data ? null : <Loading model={model} promiseState={board} loadingText="Loading the leaderboard…" />;

  function toRowCB(entry) {
    return {
      uid: entry.uid,
      name: entry.name,
      initial: initialOf(entry.name),
      scoreText: entry.won ? formatMoney(entry.score) : "Lost",
      flips: entry.flips,
      won: entry.won,
      mine: entry.uid === model.user.uid,
    };
  }
  const entries = board.data ? board.data.map(toRowCB) : [];
  function isMineCB(entry) {
    return entry.mine;
  }
  const myIndex = entries.findIndex(isMineCB);
  let meText = "You're not on today's board yet. Solve today's dish to get on it!";
  if (myIndex >= 0) {
    meText = "You're #" + (myIndex + 1) + " of " + entries.length + " today · " + entries[myIndex].scoreText;
  }

  function scopeChangeACB(scope) {
    model.setLeaderboardScope(scope);
  }

  // ----- friends -----
  // The promise state of the last "add friend" -> one word and one line for the view.
  const friendState = model.friendPromiseState;
  let status = "";
  let message = "";
  if (friendState.promise && friendState.error) {
    status = "error";
    message = loadErrorText(friendState.error);
  } else if (friendState.promise && friendState.data) {
    status = "added";
    message = friendState.data.name + " is now your friend!";
  } else if (friendState.promise) {
    status = "adding";
    message = "Looking for that player…";
  }

  function copyCodeACB() {
    copyCode(model.user.uid);
  }
  function copyLinkACB() {
    copyLink(window.location.origin + window.location.pathname + "#/leaderboard?add=" + model.user.uid);
  }
  // A friend plus today's result (friendScores only has the friends who have played).
  function toFriendCB(friend) {
    const today = model.friendScores[friend.uid];
    let todayText = "Not played";
    let todayMood = "blank";
    if (today) {
      todayText = today.won ? formatMoney(today.score) : "Lost";
      todayMood = today.won ? "help" : "hurt";
    }
    return { uid: friend.uid, name: friend.name, initial: initialOf(friend.name), todayText, todayMood };
  }
  function addFriendACB(code) {
    model.addFriend(code);
  }
  function removeFriendACB(uid) {
    model.removeFriend(uid);
  }

  return (
    <LeaderboardPageView
      leaderboard={
        <LeaderboardView
          dayText={formatDay(model.today)}
          scope={model.leaderboardScope}
          entries={entries}
          meText={meText}
          meOnBoard={myIndex >= 0}
          loadingContent={loadingContent}
          onScopeChange={scopeChangeACB}
        />
      }
      friends={
        <FriendsView
          friendCode={model.user.uid}
          friends={model.friends.map(toFriendCB)}
          status={status}
          message={message}
          codeCopied={codeCopied}
          linkCopied={linkCopied}
          onCopyCode={copyCodeACB}
          onCopyLink={copyLinkACB}
          onAddFriend={addFriendACB}
          onRemoveFriend={removeFriendACB}
        />
      }
    />
  );
});
