// gameBoardView.jsx
// -----------------------------------------------------------------------------
// LAYOUT of the game page: one simple column, top to bottom:
//   status (money + guesses)  ->  guess box  ->  cards
// Props: status, guessBox, cardGrid (views the presenter already rendered)
// -----------------------------------------------------------------------------
export function GameBoardView(props) {
  return (
    <div className="page flex max-w-3xl flex-col gap-4">
      {props.status}
      {props.guessBox}
      {props.cardGrid}
    </div>
  );
}
