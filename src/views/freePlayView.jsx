// freePlayView.jsx
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// Free play: one button that deals a random dish. While a free game is still
// going on, the button to resume it comes first.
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

      {props.canResume && (
        <button className="btn-main py-3" onClick={resumeClickedACB}>
          Resume current game
        </button>
      )}
      <button className={props.canResume ? "btn-plain py-3" : "btn-main py-3"} onClick={startClickedACB}>
        {props.canResume ? "New random dish" : "Random dish"}
      </button>
      {props.dishCount !== null && (
        <p className="text-xs text-ink/70">{props.dishCount} dishes in our database so far. It grows every day.</p>
      )}
    </div>
  );
}
