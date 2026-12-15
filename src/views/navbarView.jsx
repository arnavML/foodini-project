// navbarView.jsx
// -----------------------------------------------------------------------------
// The top bar on every page: logo, streak, help, log out, and 4 page tabs.
// Props:
//   streak      -> days in a row
//   currentPath -> e.g. "/stats", to highlight the open page
//   onDailyClick(), onHelp(), onLogout()
// -----------------------------------------------------------------------------
// The same names are used everywhere in the app (titles, buttons, README).
const LINKS = [
  { path: "/", text: "Daily" },
  { path: "/free", text: "Free play" },
  { path: "/stats", text: "Stats" },
  { path: "/leaderboard", text: "Leaderboard" },
];

export function NavbarView(props) {
  function dailyClickedACB(event) {
    event.preventDefault(); // start today's game first, then show the page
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
          "caps flex flex-1 items-center justify-center border-r-3 border-ink px-1 py-2 text-center text-[11px] leading-tight tracking-normal last:border-r-0 sm:text-xs sm:tracking-widest " +
          (active ? "bg-ink text-paper" : "hover:bg-mustard")
        }
      >
        {link.text}
      </a>
    );
  }
  return (
    <nav className="border-b-3 border-ink bg-white">
      <div className="mx-auto flex max-w-lg items-center gap-2 px-4 py-3">
        <a className="mr-auto text-2xl font-black uppercase tracking-tighter" href="#/" onClick={dailyClickedACB}>
          Foodini
        </a>
        <span className="border-3 border-ink px-2 py-0.5 text-sm font-bold" title="Days in a row solved">
          🔥{props.streak}
        </span>
        <button
          className="border-3 border-ink px-2 py-0.5 text-sm font-bold hover:bg-mustard"
          onClick={helpClickedACB}
          title="How to play"
        >
          ?
        </button>
        <button className="caps px-1 underline" onClick={logoutClickedACB}>
          Log out
        </button>
      </div>
      <div className="mx-auto max-w-lg px-4">
        <div className="flex border-x-3 border-t-3 border-ink">{LINKS.map(renderLinkCB)}</div>
      </div>
    </nav>
  );
}
