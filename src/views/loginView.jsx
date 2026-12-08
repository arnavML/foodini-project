// loginView.jsx
// -----------------------------------------------------------------------------
// The first screen: what Foodini is + the "Sign in with Google" button.
// Props:
//   budget, penalty -> formatted money strings, e.g. "$10.00"
//   error           -> text to show if the last login failed (or "")
//   onLogin()
// -----------------------------------------------------------------------------
export function LoginView(props) {
  function loginClickedACB() {
    props.onLogin();
  }
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl ring-1 ring-crust">
        <h1 className="font-display text-5xl font-bold text-tomato">🍝 Foodini</h1>
        <p className="mt-3 text-lg text-ink/80">One hidden dish a day. How much money will you have left?</p>
        <ol className="mt-6 space-y-3 text-ink/90">
          <li>
            💵 You start with <b>{props.budget}</b>.
          </li>
          <li>
            🃏 <b>Flip cards</b>: each one costs money and shows an ingredient or a clue.
          </li>
          <li>
            🤔 <b>Guess the dish</b>. A wrong guess costs <b>{props.penalty}</b>.
          </li>
          <li>
            🏆 <b>Your score</b> is the money you have left. Beat your friends!
          </li>
        </ol>
        <button
          className="mt-8 w-full rounded-xl bg-tomato px-4 py-3 text-lg font-semibold text-white shadow transition hover:bg-tomato-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-tomato/40"
          onClick={loginClickedACB}
        >
          Sign in with Google
        </button>
        {props.error && <p className="mt-3 text-sm text-tomato-dark">{props.error}</p>}
      </div>
    </div>
  );
}
