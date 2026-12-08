// suspenseView.jsx
// -----------------------------------------------------------------------------
// Shown while we WAIT for a promise (the course's SuspenseView pattern).
//   no promise        -> "no data"
//   promise + error   -> the error message
//   promise, no data  -> a loading animation
// The presenter decides when to show it: it shows the real view once
// promiseState.data has arrived.
// -----------------------------------------------------------------------------
export function SuspenseView(props) {
  if (!props.promise) return <span className="block p-8 text-center text-ink/60">no data</span>;
  if (props.error) {
    return (
      <span className="mx-auto my-8 block max-w-md rounded-xl border border-tomato/30 bg-tomato/10 p-4 text-center text-tomato-dark">
        {props.error.toString()}
      </span>
    );
  }
  return <img className="mx-auto my-12 block h-24 w-24" src="/loading.svg" alt="Loading..." />;
}
