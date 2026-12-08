// resultView.jsx
// -----------------------------------------------------------------------------
// The end of a game: score, share text, and what the dish was.
// Props:
//   finished, won, isDaily
//   scoreText   -> "$6.40"
//   shareText   -> emoji summary to paste to friends
//   copied      -> true right after "Copy" was clicked
//   dish        -> { title, image, summary, sourceUrl }
//   onCopyShare(), onBackToBoard(), onPlayFree(), onLeaderboard()
// -----------------------------------------------------------------------------
const BUTTON = "rounded-xl px-4 py-2 font-semibold ring-1 ring-crust hover:bg-crust";
const MAIN_BUTTON = "rounded-xl bg-tomato px-4 py-2 font-semibold text-white hover:bg-tomato-dark";

export function ResultView(props) {
  function copyClickedACB() {
    props.onCopyShare();
  }
  function backClickedACB() {
    props.onBackToBoard();
  }
  function freeClickedACB() {
    props.onPlayFree();
  }
  function leaderboardClickedACB() {
    props.onLeaderboard();
  }

  if (!props.finished) {
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <p className="text-lg">Your game isn't finished yet!</p>
        <button className={MAIN_BUTTON + " mt-4"} onClick={backClickedACB}>
          Back to the game
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-crust">
        <h1 className="font-display text-4xl font-bold">{props.won ? "🎉 You got it!" : "😵 Not this time"}</h1>
        <p className="mt-2 text-lg">
          Score: <b className={props.won ? "text-basil" : "text-tomato"}>{props.scoreText}</b>
        </p>
        <pre className="mx-auto mt-4 inline-block whitespace-pre-wrap rounded-xl bg-cream px-4 py-3 text-left font-sans">
          {props.shareText}
        </pre>
        <div className="mt-3">
          <button className={MAIN_BUTTON} onClick={copyClickedACB}>
            {props.copied ? "Copied! ✅" : "Copy & share"}
          </button>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-crust md:flex">
        {props.dish.image && (
          <img className="h-56 w-full object-cover md:h-auto md:w-72" src={props.dish.image} alt={props.dish.title} />
        )}
        <div className="p-6">
          <p className="text-sm uppercase tracking-wide text-ink/50">The dish was</p>
          <h2 className="font-display text-2xl font-bold">{props.dish.title}</h2>
          <p className="mt-2 line-clamp-5 text-sm text-ink/80">{props.dish.summary}</p>
          {props.dish.sourceUrl && (
            <a
              className="mt-3 inline-block font-semibold text-tomato hover:underline"
              href={props.dish.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              See the full recipe ↗
            </a>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button className={BUTTON} onClick={backClickedACB}>
          See all cards
        </button>
        {props.isDaily && (
          <button className={BUTTON} onClick={leaderboardClickedACB}>
            Leaderboard
          </button>
        )}
        <button className={MAIN_BUTTON} onClick={freeClickedACB}>
          Play free mode
        </button>
      </div>
      {props.isDaily && (
        <p className="mt-4 text-center text-sm text-ink/60">Come back tomorrow for a new daily dish!</p>
      )}
    </div>
  );
}
