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
const MEDALS = ["🥇", "🥈", "🥉"];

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
    return (
      "rounded-lg px-3 py-1 text-sm font-semibold " + (props.scope === scope ? "bg-ink text-white" : "hover:bg-crust")
    );
  }
  function renderRowCB(entry, index) {
    return (
      <li
        key={entry.uid}
        className={"flex items-center gap-3 rounded-xl px-3 py-2 " + (entry.mine ? "bg-saffron/20" : "")}
      >
        <span className="w-7 text-center">{MEDALS[index] || index + 1}</span>
        <span className="flex-1 font-semibold">{entry.name}</span>
        <span className="text-xs text-ink/50">{entry.flips} cards</span>
        <span className="w-16 text-right font-display font-bold">{entry.scoreText}</span>
      </li>
    );
  }

  let content = props.loadingContent;
  if (!content && props.entries.length === 0) {
    content = <p className="py-6 text-center text-ink/50">Nobody has finished today's dish yet. Be the first!</p>;
  }
  if (!content) {
    content = <ol className="flex flex-col gap-1">{props.entries.map(renderRowCB)}</ol>;
  }

  return (
    <section className="panel">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h1 className="title mr-auto">Today · {props.dayText}</h1>
        <button className={tabClass("everyone")} onClick={everyoneClickedACB}>
          Everyone
        </button>
        <button className={tabClass("friends")} onClick={friendsClickedACB}>
          Friends
        </button>
        <button className="rounded-lg px-2 py-1 hover:bg-crust" onClick={refreshClickedACB} title="Reload">
          ⟳
        </button>
      </div>
      {content}
    </section>
  );
}
