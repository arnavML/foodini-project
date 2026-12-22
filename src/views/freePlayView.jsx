// freePlayView.jsx
// -----------------------------------------------------------------------------
// Free play: one button that deals a random dish.
// Props:
//   canResume -> a free game is still going on
//   dishCount -> how many dishes our database has (null = not known yet)
//   onStart(), onResume()
// -----------------------------------------------------------------------------
export function FreePlayView(props) {
  function startClickedACB() {
    props.onStart();
  }
  function resumeClickedACB() {
    props.onResume();
  }
  return (
    <div className="page flex flex-col gap-4">
      <h1 className="title">Free play</h1>
      <p className="text-sm">Practice with a random dish, as often as you like. No streak, no leaderboard.</p>

      <button className="btn-main py-3" onClick={startClickedACB}>
        Random dish
      </button>
      {props.canResume && (
        <button className="btn-plain" onClick={resumeClickedACB}>
          Resume current game
        </button>
      )}
      {props.dishCount !== null && (
        <p className="text-xs text-ink/70">{props.dishCount} dishes in our database so far. It grows every day.</p>
      )}
    </div>
  );
}
