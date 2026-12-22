// resultView.jsx
// -----------------------------------------------------------------------------
// The end of a game: score, share text, and what the dish was.
// Props:
//   finished, won, isDaily, gaveUp
//   scoreText  -> "$46"
//   facts      -> [{ label, value }] daily game: streak, today's rank, next dish (else [])
//   shareText  -> emoji summary to paste to friends
//   copied     -> true right after "Copy" was clicked
//   answer     -> the dish's everyday name, "Goulash" (what you had to guess)
//   discordText -> "Posted to our Discord ✓", or "" when there is nothing to say
//   dish       -> { title, image, summary, sourceUrl }
//   onCopyShare(), onBackToBoard(), onPlayFree(), onLeaderboard()
// -----------------------------------------------------------------------------
export function ResultView(props) {
  function renderFactCB(fact) {
    return (
      <div key={fact.label} className="border-3 border-ink bg-white p-2 text-center">
        <div className="text-lg font-black leading-tight">{fact.value}</div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-ink/70">{fact.label}</div>
      </div>
    );
  }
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
      <div className="page">
        <p className="panel">This dish isn't solved yet.</p>
        <button className="btn-main mt-4 w-full" onClick={backClickedACB}>
          Back to the game
        </button>
      </div>
    );
  }

  return (
    <div className="page flex flex-col gap-5">
      <section
        className={
          "border-3 border-ink p-5 text-white shadow-[5px_5px_0_var(--color-ink)] " + (props.won ? "bg-hit" : "bg-miss")
        }
      >
        <p className="caps">{props.won ? "Solved" : "Not solved"}</p>
        <p className="text-6xl font-black tracking-tighter">{props.scoreText}</p>
        <p className="caps">{props.gaveUp ? "score · you gave up, so it's $0" : "score"}</p>
      </section>
      {props.facts.length > 0 && <div className="-mt-2 grid grid-cols-3 gap-2">{props.facts.map(renderFactCB)}</div>}
      {props.discordText && <p className="-mt-2 text-center text-xs font-bold text-ink/70">{props.discordText}</p>}

      <section className="panel">
        <p className="caps">The dish was</p>
        <h1 className="title mt-1">{props.answer}</h1>
        {props.dish.title !== props.answer && <p className="text-sm text-ink/70">Recipe: {props.dish.title}</p>}
        {props.dish.image && (
          <img className="mt-3 aspect-video w-full border-3 border-ink object-cover" src={props.dish.image} alt="" />
        )}
        <p className="mt-3 line-clamp-4 text-sm">{props.dish.summary}</p>
        {props.dish.sourceUrl && (
          <a className="caps mt-2 inline-block underline" href={props.dish.sourceUrl} target="_blank" rel="noreferrer">
            Full recipe ↗
          </a>
        )}
      </section>

      <section>
        <pre className="border-3 border-ink bg-white p-3 font-mono whitespace-pre-wrap">{props.shareText}</pre>
        <button className="btn-main mt-2 w-full" onClick={copyClickedACB}>
          {props.copied ? "Copied ✓" : "Copy result"}
        </button>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <button className="btn-plain" onClick={backClickedACB}>
          All tiles
        </button>
        {props.isDaily ? (
          <button className="btn-plain" onClick={leaderboardClickedACB}>
            Leaderboard
          </button>
        ) : (
          <button className="btn-plain" onClick={freeClickedACB}>
            Play again
          </button>
        )}
      </div>
      {props.isDaily && (
        <button className="caps text-center underline" onClick={freeClickedACB}>
          New dish tomorrow · practise in free play →
        </button>
      )}
    </div>
  );
}
