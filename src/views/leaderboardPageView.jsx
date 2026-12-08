// leaderboardPageView.jsx
// -----------------------------------------------------------------------------
// LAYOUT of the leaderboard page: leaderboard, with friends beside it on wide
// screens (below it on phones).
// Props: leaderboard, friends (views the presenter already rendered)
// -----------------------------------------------------------------------------
export function LeaderboardPageView(props) {
  return (
    <div className="page grid items-start gap-4 lg:grid-cols-[1fr_300px]">
      {props.leaderboard}
      {props.friends}
    </div>
  );
}
