// gameBoardView.jsx
// -----------------------------------------------------------------------------
// LAYOUT of the game page: one narrow column, top to bottom:
//   status (money + guesses)  ->  daily bonus  ->  guess box  ->  tiles
// Props: status, bonus, guessBox, cardGrid (already rendered by the presenter;
//        bonus is null in free play)
// -----------------------------------------------------------------------------
export function GameBoardView(props) {
  return (
    <div className="page flex flex-col gap-5">
      {props.status}
      {props.bonus}
      {props.guessBox}
      {props.cardGrid}
    </div>
  );
}
