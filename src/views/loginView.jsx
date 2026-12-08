// loginView.jsx
// -----------------------------------------------------------------------------
// The first screen: what Foodini is + "Sign in with Google".
// Props:
//   budget, penalty -> "$100", "$10"
//   error           -> text if the last login failed, otherwise ""
//   onLogin()
// -----------------------------------------------------------------------------
export function LoginView(props) {
  function loginClickedACB() {
    props.onLogin();
  }
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="panel w-full max-w-sm p-8 text-center">
        <div className="text-6xl">🍝</div>
        <h1 className="mt-2 font-display text-4xl font-bold text-tomato">Foodini</h1>
        <p className="mt-2 text-ink/70">One hidden dish a day. Flip cards for hints, then guess it.</p>

        <div className="mt-6 grid grid-cols-3 gap-2 text-sm">
          <div className="rounded-xl bg-cream p-3">
            <b className="block text-lg">{props.budget}</b>to start
          </div>
          <div className="rounded-xl bg-cream p-3">
            <b className="block text-lg">🃏</b>cards cost money
          </div>
          <div className="rounded-xl bg-cream p-3">
            <b className="block text-lg">−{props.penalty}</b>per wrong guess
          </div>
        </div>
        <p className="mt-4 text-sm text-ink/60">Your score is the money you have left.</p>

        <button className="btn-main mt-6 w-full py-3 text-lg" onClick={loginClickedACB}>
          Sign in with Google
        </button>
        {props.error && <p className="mt-3 text-sm text-tomato-dark">{props.error}</p>}
      </div>
    </div>
  );
}
