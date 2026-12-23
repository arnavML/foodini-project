// leaderboardPageView.jsx
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// LAYOUT of the leaderboard page: leaderboard on top, friends below.
// Props: leaderboard, friends (views the presenter already rendered)
// -----------------------------------------------------------------------------
export function LeaderboardPageView(props) {
  return (
    <div className="page flex flex-col gap-6">
      {props.leaderboard}
      {props.friends}
    </div>
  );
}
