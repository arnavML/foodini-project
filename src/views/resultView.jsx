// resultView.jsx
// -----------------------------------------------------------------------------
// The end of a game: score, share text, and what the dish was.
// Props:
//   finished, won, isDaily
//   scoreText  -> "$76"
//   shareText  -> emoji summary to paste to friends
//   copied     -> true right after "Copy" was clicked
//   dish       -> { title, image, summary, sourceUrl }
//   onCopyShare(), onBackToBoard(), onPlayFree(), onLeaderboard()
// -----------------------------------------------------------------------------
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
      <div className="page max-w-md text-center">
        <p className="panel">
          Your game isn't finished yet!
          <button className="btn-main mt-4 w-full" onClick={backClickedACB}>
            Back to the game
          </button>
        </p>
      </div>
    );
  }

  return (
    <div className="page flex max-w-2xl flex-col gap-4">
      <section className="panel text-center">
        <p className="text-5xl">{props.won ? "🎉" : "😵"}</p>
        <h1 className="title mt-2">{props.won ? "You got it!" : "Not this time"}</h1>
        <p className={"mt-1 font-display text-4xl font-bold " + (props.won ? "text-basil" : "text-tomato")}>
          {props.scoreText}
        </p>
        <p className="caps">score</p>
        <pre className="mx-auto mt-4 w-fit whitespace-pre-wrap rounded-xl bg-cream px-4 py-3 text-left font-sans">
          {props.shareText}
        </pre>
        <button className="btn-plain mt-3" onClick={copyClickedACB}>
          {props.copied ? "Copied ✓" : "Copy to share"}
        </button>
      </section>

      <section className="panel overflow-hidden p-0 sm:flex">
        {props.dish.image && (
          <img className="h-48 w-full object-cover sm:h-auto sm:w-60" src={props.dish.image} alt="" />
        )}
        <div className="p-5">
          <p className="caps">The dish was</p>
          <h2 className="font-display text-2xl font-bold">{props.dish.title}</h2>
          <p className="mt-2 line-clamp-4 text-sm text-ink/70">{props.dish.summary}</p>
          {props.dish.sourceUrl && (
            <a
              className="mt-2 inline-block text-sm font-semibold text-tomato hover:underline"
              href={props.dish.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              Full recipe ↗
            </a>
          )}
        </div>
      </section>

      <div className="flex flex-wrap justify-center gap-2">
        <button className="btn-plain" onClick={backClickedACB}>
          See all cards
        </button>
        {props.isDaily && (
          <button className="btn-plain" onClick={leaderboardClickedACB}>
            Leaderboard
          </button>
        )}
        <button className="btn-main" onClick={freeClickedACB}>
          Play free mode
        </button>
      </div>
      {props.isDaily && <p className="text-center text-sm text-ink/50">A new dish comes tomorrow.</p>}
    </div>
  );
}
