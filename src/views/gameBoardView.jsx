// gameBoardView.jsx
// -----------------------------------------------------------------------------
// LAYOUT of the game page: one narrow column, top to bottom:
//   status (money + guesses, with the daily pizza in its corner)  ->
//   guess box  ->  tiles
// Props: status, guessBox, cardGrid (already rendered by the presenter)
// -----------------------------------------------------------------------------
export function GameBoardView(props) {
  return (
    <div className="page flex flex-col gap-5">
      {props.status}
      {props.guessBox}
      {props.cardGrid}
    </div>
  );
}
