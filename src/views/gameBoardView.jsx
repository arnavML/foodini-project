// gameBoardView.jsx
// -----------------------------------------------------------------------------
// The LAYOUT of the game page. It only places the other views:
//
//   wide screens:   [ side panel ] [   card grid    ] [ guesses ]
//                                  [   guess box    ]
//   phones:         side panel, guess box, cards, guesses (stacked)
//
// Props: sidePanel, cardGrid, guessBox, guessesPanel (already rendered views)
// -----------------------------------------------------------------------------
export function GameBoardView(props) {
  return (
    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[220px_1fr_220px]">
      <aside className="lg:sticky lg:top-20 lg:self-start">{props.sidePanel}</aside>
      <main className="flex flex-col gap-4">
        {props.guessBox}
        {props.cardGrid}
      </main>
      <aside className="lg:sticky lg:top-20 lg:self-start">{props.guessesPanel}</aside>
    </div>
  );
}
