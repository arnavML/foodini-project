// loginView.jsx
// Main contributor: Jima Khadrou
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
  const rules = [
    ["1", "Start with " + props.budget + "."],
    ["2", "Pay to flip tiles: ingredients and clues."],
    ["3", "Guess the dish. Wrong = −" + props.penalty + "."],
    ["4", "Score = money left."],
  ];
  function renderRuleCB(rule) {
    return (
      <li key={rule[0]} className="flex border-b-3 border-ink last:border-b-0">
        <span className="w-10 shrink-0 border-r-3 border-ink bg-mustard py-2 text-center font-black">{rule[0]}</span>
        <span className="px-3 py-2">{rule[1]}</span>
      </li>
    );
  }
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <h1 className="text-6xl font-black uppercase tracking-tighter">Foodini</h1>
        <p className="caps mt-1">One hidden dish. Every day.</p>
        <p className="mt-3 text-sm">A daily puzzle of a few minutes for people who love food. Find the dish, keep your streak, beat your friends.</p>
        <ol className="panel mt-6 p-0">{rules.map(renderRuleCB)}</ol>
        <button className="btn-main mt-6 w-full py-3 text-lg" onClick={loginClickedACB}>
          Sign in with Google
        </button>
        {props.error && <p className="mt-3 border-3 border-ink bg-miss p-2 text-sm text-white">{props.error}</p>}
      </div>
    </div>
  );
}
