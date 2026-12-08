// navbarView.jsx
// -----------------------------------------------------------------------------
// The top bar on every page.
// Props:
//   user        -> { displayName, photoURL }
//   streak      -> number of days in a row
//   currentPath -> e.g. "/stats", to highlight the open page
//   onDailyClick(), onHelp(), onLogout()
// -----------------------------------------------------------------------------
const LINKS = [
  { path: "/", text: "Today's dish" },
  { path: "/free", text: "Free play" },
  { path: "/stats", text: "Stats" },
  { path: "/leaderboard", text: "Leaderboard" },
];

export function NavbarView(props) {
  function dailyClickedACB(event) {
    event.preventDefault();
    props.onDailyClick();
  }
  function helpClickedACB() {
    props.onHelp();
  }
  function logoutClickedACB() {
    props.onLogout();
  }
  function renderLinkCB(link) {
    const active = props.currentPath === link.path;
    return (
      <a
        key={link.path}
        href={"#" + link.path}
        onClick={link.path === "/" ? dailyClickedACB : undefined}
        className={
          "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition " +
          (active ? "bg-tomato text-white" : "text-ink/80 hover:bg-crust")
        }
      >
        {link.text}
      </a>
    );
  }
  return (
    <nav className="sticky top-0 z-20 border-b border-crust bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-2">
        <a className="font-display text-2xl font-bold text-tomato" href="#/" onClick={dailyClickedACB}>
          🍝 Foodini
        </a>
        <div className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {LINKS.map(renderLinkCB)}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="rounded-full bg-saffron/20 px-2.5 py-1 text-sm font-semibold" title="Days in a row solved">
            🔥 {props.streak}
          </span>
          <button
            className="h-8 w-8 rounded-full bg-white font-bold text-ink/70 ring-1 ring-crust hover:bg-crust"
            onClick={helpClickedACB}
            title="How to play"
          >
            ?
          </button>
          {props.user.photoURL && (
            <img className="h-8 w-8 rounded-full" src={props.user.photoURL} alt="" referrerPolicy="no-referrer" />
          )}
          <button className="text-sm text-ink/60 hover:text-ink" onClick={logoutClickedACB}>
            Log out
          </button>
        </div>
      </div>
    </nav>
  );
}
