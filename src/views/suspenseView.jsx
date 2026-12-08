// suspenseView.jsx
// -----------------------------------------------------------------------------
// Shown while we WAIT for a promise (the course's SuspenseView pattern).
//   no promise        -> "no data"
//   promise + error   -> the error message
//   promise, no data  -> a loading animation
// -----------------------------------------------------------------------------
export function SuspenseView(props) {
  if (!props.promise) return <p className="page caps text-center">no data</p>;
  if (props.error) {
    return (
      <div className="page">
        <p className="border-3 border-ink bg-miss p-4 font-bold text-white">{props.error.toString()}</p>
      </div>
    );
  }
  return <img className="mx-auto my-16 block h-16 w-16" src="/loading.svg" alt="Loading..." />;
}
