// leaderboardView.jsx
// -----------------------------------------------------------------------------
// Today's top scores, for everyone or only friends.
// Props:
//   dayText        -> "8 Dec"
//   scope          -> "everyone" | "friends"
//   entries        -> [{ uid, name, scoreText, flips, mine }] (when loaded)
//   loadingContent -> a SuspenseView while loading, otherwise null
//   onScopeChange(scope), onRefresh()
// -----------------------------------------------------------------------------
export function LeaderboardView(props) {
  function everyoneClickedACB() {
    props.onScopeChange("everyone");
  }
  function friendsClickedACB() {
    props.onScopeChange("friends");
  }
  function refreshClickedACB() {
    props.onRefresh();
  }
  function tabClass(scope) {
    return "caps flex-1 py-2 " + (props.scope === scope ? "bg-ink text-paper" : "bg-white hover:bg-mustard");
  }
  function renderRowCB(entry, index) {
    return (
      <li
        key={entry.uid}
        className={
          "flex items-center border-b-3 border-ink last:border-b-0 " + (entry.mine ? "bg-mustard" : "bg-white")
        }
      >
        <span className="w-10 border-r-3 border-ink py-2 text-center font-black">{index + 1}</span>
        <span className="flex-1 truncate px-3 font-bold">{entry.name}</span>
        <span className="px-2 text-xs text-ink/60">{entry.flips} tiles</span>
        <span className="w-16 border-l-3 border-ink py-2 text-center font-black">{entry.scoreText}</span>
      </li>
    );
  }

  let content = props.loadingContent;
  if (!content && props.entries.length === 0) {
    content = <p className="panel text-sm">Nobody has finished today's dish yet. Be the first!</p>;
  }
  if (!content) {
    content = (
      <ol className="border-3 border-ink shadow-[5px_5px_0_var(--color-ink)]">{props.entries.map(renderRowCB)}</ol>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between">
        <h1 className="title">Leaderboard · {props.dayText}</h1>
        <button className="caps underline" onClick={refreshClickedACB}>
          Reload
        </button>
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
