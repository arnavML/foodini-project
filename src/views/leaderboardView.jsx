// leaderboardView.jsx
// -----------------------------------------------------------------------------
// Today's top scores, for everyone or only friends.
// Props:
//   dateKey, scope ("everyone" | "friends")
//   entries        -> [{ uid, name, photoURL, scoreText, flips, mine }] (when loaded)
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
      "rounded-lg px-4 py-1.5 text-sm font-semibold " +
      (props.scope === scope ? "bg-tomato text-white" : "hover:bg-crust")
    );
  }
  function renderRowCB(entry, index) {
    return (
      <tr key={entry.uid} className={"border-t border-crust " + (entry.mine ? "bg-saffron/15 font-semibold" : "")}>
        <td className="px-3 py-2 text-center">{MEDALS[index] || index + 1}</td>
        <td className="px-3 py-2">
          <span className="flex items-center gap-2">
            {entry.photoURL && (
              <img className="h-7 w-7 rounded-full" src={entry.photoURL} alt="" referrerPolicy="no-referrer" />
            )}
            {entry.name}
          </span>
        </td>
        <td className="px-3 py-2 text-right">{entry.scoreText}</td>
        <td className="px-3 py-2 text-right">{entry.flips}</td>
      </tr>
    );
  }

  let content = props.loadingContent;
  if (!content && props.entries.length === 0) {
    content = <p className="p-6 text-center text-ink/60">Nobody has finished today's dish yet. Be the first!</p>;
  }
  if (!content) {
    content = (
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wide text-ink/60">
            <th className="px-3 py-2 text-center">#</th>
            <th className="px-3 py-2">Player</th>
            <th className="px-3 py-2 text-right">Money left</th>
            <th className="px-3 py-2 text-right">Cards</th>
          </tr>
        </thead>
        <tbody>{props.entries.map(renderRowCB)}</tbody>
      </table>
    );
  }

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-crust">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto font-display text-2xl font-bold">🏆 Leaderboard {props.dateKey}</h1>
        <button className={tabClass("everyone")} onClick={everyoneClickedACB}>
          Everyone
        </button>
        <button className={tabClass("friends")} onClick={friendsClickedACB}>
          Friends
        </button>
        <button className="rounded-lg px-3 py-1.5 hover:bg-crust" onClick={refreshClickedACB} title="Reload">
          ⟳
        </button>
      </div>
      <div className="mt-4 overflow-x-auto">{content}</div>
    </section>
  );
}
