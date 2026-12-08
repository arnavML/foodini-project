// leaderboardPresenter.jsx
// -----------------------------------------------------------------------------
// PRESENTER for the leaderboard page: LeaderboardView + FriendsView, placed
// side by side by LeaderboardPageView.
// The leaderboard data is fetched by model.leaderboardEffect(), which a
// reaction in main.jsx calls when the scope / friends / date change.
// -----------------------------------------------------------------------------
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { LeaderboardView } from "../views/leaderboardView.jsx";
import { FriendsView } from "../views/friendsView.jsx";
import { SuspenseView } from "../views/suspenseView.jsx";
import { LeaderboardPageView } from "../views/leaderboardPageView.jsx";
import { formatMoney } from "../model/gameLogic.js";

export const Leaderboard = observer(function LeaderboardRender(props) {
  const model = props.model;
  const [codeCopied, setCodeCopied] = useState(false);

  // ----- leaderboard -----
  const board = model.leaderboardPromiseState;
  const loadingContent = board.data ? null : <SuspenseView promise={board.promise} error={board.error} />;

  function toRowCB(entry) {
    return {
      uid: entry.uid,
      name: entry.name,
      photoURL: entry.photoURL,
      scoreText: entry.won ? formatMoney(entry.score) : "—",
      flips: entry.flips,
      mine: entry.uid === model.user.uid,
    };
  }
  const entries = board.data ? board.data.map(toRowCB) : [];

  function scopeChangeACB(scope) {
    model.setLeaderboardScope(scope);
  }
  function refreshACB() {
    model.leaderboardEffect();
  }

  // ----- friends -----
  const friendState = model.friendPromiseState;
  let status = "";
  let message = "";
  if (friendState.promise && friendState.error) {
    status = "error";
    message = friendState.error.message;
  } else if (friendState.promise && friendState.data) {
    status = "added";
    message = friendState.data.name + " is now your friend!";
  } else if (friendState.promise) {
    status = "adding";
    message = "Looking for that player…";
  }

  function copyCodeACB() {
    function copiedACB() {
      setCodeCopied(true);
    }
    navigator.clipboard.writeText(model.user.uid).then(copiedACB).catch(console.error);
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
          dateKey={model.today}
          scope={model.leaderboardScope}
          entries={entries}
          loadingContent={loadingContent}
          onScopeChange={scopeChangeACB}
          onRefresh={refreshACB}
        />
      }
      friends={
        <FriendsView
          friendCode={model.user.uid}
          friends={model.friends}
          status={status}
          message={message}
          codeCopied={codeCopied}
          onCopyCode={copyCodeACB}
          onAddFriend={addFriendACB}
          onRemoveFriend={removeFriendACB}
        />
      }
    />
  );
});
