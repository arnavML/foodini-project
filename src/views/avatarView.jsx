// avatarView.jsx
// Main contributor: Jima Khadrou
// -----------------------------------------------------------------------------
// A square with the first letter of a player's name, for the leaderboard and the
// friends list.
// Props:
//   initial -> "A"
//   look    -> the colour classes, e.g. "bg-sky"
//   big     -> true for the winner on the podium
// -----------------------------------------------------------------------------
export function AvatarView(props) {
  return (
    <span
      className={
        "flex shrink-0 items-center justify-center border-3 border-ink font-black uppercase " +
        (props.big ? "h-12 w-12 text-xl " : "h-8 w-8 text-sm ") +
        props.look
      }
      aria-hidden="true"
    >
      {props.initial}
    </span>
  );
}
