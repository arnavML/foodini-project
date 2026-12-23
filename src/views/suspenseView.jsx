// suspenseView.jsx
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// Shown while we WAIT for a promise (the course's SuspenseView pattern).
//   no promise        -> "no data"
//   promise + error   -> what went wrong, in plain words, and a button
//   promise, no data  -> a loading animation with a line about what we wait for
// Props:
//   promise
//   loadingText  -> "Setting today's table…"
//   errorText    -> "" or the message (loadErrorModel.js)
//   actionText   -> the button under the message: "Try again" ("" = no button)
//   onAction()
// -----------------------------------------------------------------------------
export function SuspenseView(props) {
  function actionClickedACB() {
    props.onAction();
  }
  if (!props.promise) return <p className="page caps text-center">no data</p>;
  if (props.errorText) {
    return (
      <div className="page">
        <div className="panel mx-auto flex w-full max-w-sm flex-col gap-3" role="alert">
          <p className="title">That didn't work</p>
          <p className="text-sm">{props.errorText}</p>
          {props.actionText && (
            <button className="btn-main" onClick={actionClickedACB}>
              {props.actionText}
            </button>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="my-16 flex flex-col items-center gap-4 px-4 text-center" role="status">
      <img className="h-16 w-16" src="/loading.svg" alt="" />
      <p className="caps">{props.loadingText || "Loading…"}</p>
    </div>
  );
}
