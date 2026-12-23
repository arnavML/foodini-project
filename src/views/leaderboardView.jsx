// leaderboardView.jsx
// -----------------------------------------------------------------------------
// Today's top scores, for everyone or only friends. It updates LIVE (the model
// listens to Firestore), so there is no reload button. The top three stand on
// a podium, everyone else is in the list below, and a bar on top tells you
// where you are.
// Props:
//   dayText        -> "8 Dec"
//   scope          -> "everyone" | "friends"
//   entries        -> [{ uid, name, initial, scoreText, flips, won, mine }]
//                     best first (when loaded)
//   meText         -> "You're #4 of 23 today · $54", or the "not yet" text
//   meOnBoard      -> true when you are in the entries
//   loadingContent -> a SuspenseView while loading, otherwise null
//   onScopeChange(scope)
// -----------------------------------------------------------------------------
// The podium: 2nd, 1st, 3rd from left to right, each with its own block height.
const PODIUM = [
  { place: 1, block: "h-12", avatar: "bg-sky" },
  { place: 0, block: "h-20", avatar: "bg-mustard" },
  { place: 2, block: "h-8", avatar: "bg-paper" },
];

// A square with the first letter of a player's name. big: for the winner.
function Avatar(props) {
  return (
    <span
      className={
        "flex shrink-0 items-center justify-center border-3 border-ink font-black uppercase " +
        (props.big ? "h-12 w-12 text-xl " : "h-8 w-8 text-sm ") +
        props.look
      }
      aria-hidden="true"
    >
      {props.initial}
    </span>
  );
}

export function LeaderboardView(props) {
  function everyoneClickedACB() {
    props.onScopeChange("everyone");
  }
  function friendsClickedACB() {
    props.onScopeChange("friends");
  }
  function tabClass(scope) {
    return "caps flex-1 py-2 " + (props.scope === scope ? "bg-ink text-paper" : "bg-white hover:bg-mustard");
  }
  // One step of the podium (an empty space if fewer than 3 players are on the board).
  function renderStepCB(step) {
    const entry = props.entries[step.place];
    if (!entry) return <div key={step.place} className="flex-1" />;
    return (
      <div key={step.place} className="flex min-w-0 flex-1 flex-col items-center gap-1">
        <Avatar initial={entry.initial} look={entry.mine ? "bg-ink text-mustard" : step.avatar} big={step.place === 0} />
        <span className="w-full truncate text-center text-xs font-bold">{entry.mine ? "You" : entry.name}</span>
        <span className="text-lg font-black leading-none">{entry.scoreText}</span>
        <div className={"flex w-full items-start justify-center border-3 border-ink bg-ink pt-1 text-xl font-black text-paper " + step.block}>
          {step.place + 1}
        </div>
      </div>
    );
  }
  function renderRowCB(entry, index) {
    const rank = index + 4; // the list starts after the podium
    return (
      <li
        key={entry.uid}
        className={"flex items-center gap-3 border-b-3 border-ink px-3 py-2 last:border-b-0 " + (entry.mine ? "bg-mustard" : "bg-white")}
      >
        <span className="w-6 text-center font-black">{rank}</span>
        <Avatar initial={entry.initial} look="bg-paper" />
        <span className="min-w-0 flex-1 truncate font-bold">{entry.mine ? entry.name + " (you)" : entry.name}</span>
        <span className="hidden text-xs text-ink/70 sm:inline">{entry.flips} cards</span>
        <span className={"w-14 text-right font-black " + (entry.won ? "" : "text-miss")}>{entry.scoreText}</span>
      </li>
    );
  }

  let content = props.loadingContent;
  if (!content && props.entries.length === 0) {
    content = (
      <p className="panel text-sm">
        {props.scope === "friends" ? "None of your friends has finished today's dish yet." : "Nobody has finished today's dish yet. Be the first!"}
      </p>
    );
  }
  if (!content) {
    const rest = props.entries.slice(3);
    content = (
      <>
        <p className={"border-3 border-ink px-3 py-2 text-sm font-bold " + (props.meOnBoard ? "bg-mustard" : "bg-white text-ink/70")}>{props.meText}</p>
        <div className="panel flex items-end gap-2 pt-6">{PODIUM.map(renderStepCB)}</div>
        {rest.length > 0 && <ol className="border-3 border-ink shadow-[5px_5px_0_var(--color-ink)]">{rest.map(renderRowCB)}</ol>}
      </>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="caps text-ink/70">Today · {props.dayText}</p>
          <h1 className="title">Leaderboard</h1>
        </div>
        <span className="caps flex items-center gap-1.5 border-3 border-ink bg-white px-2 py-1 text-[10px]" title="Updates by itself when someone finishes">
          <span className="h-2.5 w-2.5 animate-pulse bg-hit" />
          Live
        </span>
      </div>
      <div className="flex border-3 border-ink">
        <button className={tabClass("everyone") + " border-r-3 border-ink"} onClick={everyoneClickedACB}>
          Everyone
        </button>
        <button className={tabClass("friends")} onClick={friendsClickedACB}>
          Friends
        </button>
      </div>
      {content}
    </section>
  );
}
