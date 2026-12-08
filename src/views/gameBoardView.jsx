// gameBoardView.jsx
// -----------------------------------------------------------------------------
// LAYOUT of the game page: one narrow column, top to bottom:
//   status (money + guesses)  ->  guess box  ->  tiles
// Props: status, guessBox, cardGrid (views the presenter already rendered)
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
