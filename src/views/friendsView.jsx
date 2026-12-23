// friendsView.jsx
// -----------------------------------------------------------------------------
// Your friends and how they did today (live), and ways to add more: an invite
// link (opening it adds you as a friend), your friend code, and a form to add
// a friend by code.
// Props:
//   friendCode -> your code (your uid)
//   friends    -> [{ uid, name, initial, todayText, todayMood }]
//                 todayMood: "help" (solved), "hurt" (not solved), "blank" (not played yet)
//   status     -> "" | "adding" | "added" | "error"
//   message    -> text about the last "add friend" attempt
//   codeCopied, linkCopied
//   onCopyCode(), onCopyLink(), onAddFriend(code), onRemoveFriend(uid)
// -----------------------------------------------------------------------------
// The colours of a friend's result today, by todayMood.
const TODAY_LOOK = { help: "bg-hit text-white", hurt: "bg-miss text-white", blank: "bg-paper text-ink/70" };

export function FriendsView(props) {
  function copyCodeClickedACB() {
    props.onCopyCode();
  }
  function copyLinkClickedACB() {
    props.onCopyLink();
  }
  // We read the typed code from the form when it is submitted, so the text
  // field needs no state of its own in the model.
  function formSubmittedACB(event) {
    event.preventDefault(); // stop the browser from reloading the page
    const input = event.target.elements.friendCode;
    props.onAddFriend(input.value);
    input.value = "";
  }
  function renderFriendCB(friend) {
    function removeClickedACB() {
      props.onRemoveFriend(friend.uid);
    }
    return (
      <li key={friend.uid} className="flex items-center gap-3 border-b-3 border-ink px-3 py-2 last:border-b-0">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center border-3 border-ink bg-sky text-sm font-black uppercase" aria-hidden="true">
          {friend.initial}
        </span>
        <span className="min-w-0 flex-1 truncate font-bold">{friend.name}</span>
        <span className={"border-2 border-ink px-1.5 py-0.5 text-[11px] font-bold uppercase " + TODAY_LOOK[friend.todayMood]}>{friend.todayText}</span>
        <button className="px-1 text-lg font-black text-ink/65 hover:text-miss" onClick={removeClickedACB} title={"Remove " + friend.name} aria-label={"Remove " + friend.name}>
          ×
        </button>
      </li>
    );
  }
  const messageColor = props.status === "error" ? "text-miss" : props.status === "added" ? "text-hit" : "text-ink/70";

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between">
        <h2 className="title text-xl">Friends</h2>
        <span className="caps text-ink/70">{props.friends.length} added</span>
      </div>

      {props.friends.length === 0 ? (
        <p className="panel text-sm text-ink/70">No friends yet. Send someone your invite link: when they open it, you are friends.</p>
      ) : (
        <ul className="border-3 border-ink bg-white shadow-[5px_5px_0_var(--color-ink)]">{props.friends.map(renderFriendCB)}</ul>
      )}

      <div className="panel flex flex-col gap-3">
        <p className="caps">Add friends</p>
        <div className="flex gap-2">
          <button className="btn-main flex-1 px-2 text-sm" onClick={copyLinkClickedACB}>
            {props.linkCopied ? "Link copied ✓" : "Copy invite link"}
          </button>
          <button className="btn-plain px-3 text-sm" onClick={copyCodeClickedACB} title={props.friendCode}>
            {props.codeCopied ? "Copied ✓" : "My code"}
          </button>
        </div>
        <form className="flex gap-2" onSubmit={formSubmittedACB}>
          <input name="friendCode" className="field py-1.5 text-sm" placeholder="Paste a friend's code" />
          <button className="btn-plain py-1.5 text-sm" type="submit" disabled={props.status === "adding"}>
            Add
          </button>
        </form>
        {props.message && <p className={"text-sm font-bold " + messageColor}>{props.message}</p>}
      </div>
    </section>
  );
}
