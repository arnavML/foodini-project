// navbarView.jsx
// -----------------------------------------------------------------------------
// The top bar on every page.
// Props:
//   streak      -> days in a row
//   currentPath -> e.g. "/stats", to highlight the open page
//   onDailyClick(), onHelp(), onLogout()
// -----------------------------------------------------------------------------
const LINKS = [
  { path: "/", text: "Today" },
  { path: "/free", text: "Free play" },
  { path: "/stats", text: "Stats" },
  { path: "/leaderboard", text: "Leaderboard" },
];

export function NavbarView(props) {
  function dailyClickedACB(event) {
    event.preventDefault(); // we start today's game first, then go to the page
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
          "rounded-lg px-3 py-1.5 text-sm font-semibold " +
          (active ? "bg-ink text-white" : "text-ink/70 hover:bg-crust")
        }
      >
        {link.text}
      </a>
    );
  }
  return (
    <nav className="border-b border-crust bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <a className="font-display text-xl font-bold text-tomato" href="#/" onClick={dailyClickedACB}>
          🍝 Foodini
        </a>
        <div className="order-last flex w-full gap-1 sm:order-none sm:w-auto">{LINKS.map(renderLinkCB)}</div>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <span title="Days in a row solved">🔥 {props.streak}</span>
          <button
            className="h-7 w-7 rounded-full ring-1 ring-crust hover:bg-crust"
            onClick={helpClickedACB}
            title="How to play"
          >
            ?
          </button>
          <button className="text-ink/50 hover:text-ink" onClick={logoutClickedACB}>
            Log out
          </button>
        </div>
      </div>
    </nav>
  );
}
