// suspenseView.jsx
// -----------------------------------------------------------------------------
// Shown while we WAIT for a promise (the course's SuspenseView pattern).
//   no promise        -> "no data"
//   promise + error   -> the error message
//   promise, no data  -> a loading animation
// -----------------------------------------------------------------------------
export function SuspenseView(props) {
  if (!props.promise) return <p className="page text-center text-ink/50">no data</p>;
  if (props.error) {
    return (
      <div className="page max-w-md">
        <p className="panel text-center text-tomato-dark">{props.error.toString()}</p>
      </div>
    );
  }
  return <img className="mx-auto my-16 block h-20 w-20" src="/loading.svg" alt="Loading..." />;
}
