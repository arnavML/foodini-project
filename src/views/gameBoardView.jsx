// gameBoardView.jsx
// -----------------------------------------------------------------------------
// LAYOUT of the game page: one narrow column, top to bottom:
//   status (money + guesses)  ->  daily spin  ->  guess box  ->  tiles
// Props: status, spin, guessBox, cardGrid (already rendered by the presenter;
//        spin is null in free play)
// -----------------------------------------------------------------------------
export function GameBoardView(props) {
  return (
    <div className="page flex flex-col gap-5">
      {props.status}
      {props.spin}
      {props.guessBox}
      {props.cardGrid}
    </div>
  );
}
