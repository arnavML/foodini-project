export function GameBoardView(props) {
  return (
    <div className="page flex flex-col gap-5">
      {props.status}
      {props.guessBox}
      {props.cardGrid}
    </div>
  );
}