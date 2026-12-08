// leaderboardPageView.jsx
// -----------------------------------------------------------------------------
// LAYOUT of the leaderboard page: the leaderboard, with the friends panel
// beside it on wide screens (below it on phones).
// Props: leaderboard, friends (already rendered views)
// -----------------------------------------------------------------------------
export function LeaderboardPageView(props) {
  return (
    <div className="mx-auto grid max-w-5xl gap-4 px-4 py-8 lg:grid-cols-[1fr_320px]">
      {props.leaderboard}
      <div className="lg:self-start">{props.friends}</div>
    </div>
  );
}
