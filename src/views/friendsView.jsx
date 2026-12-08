// friendsView.jsx
// -----------------------------------------------------------------------------
// Your friend code, a form to add a friend by code, and your friends.
// Props:
//   friendCode, friends -> [{ uid, name }]
//   status   -> "" | "adding" | "added" | "error"
//   message  -> text about the last "add friend" attempt
//   codeCopied
//   onCopyCode(), onAddFriend(code), onRemoveFriend(uid)
// -----------------------------------------------------------------------------
export function FriendsView(props) {
  function copyClickedACB() {
    props.onCopyCode();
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
      <li key={friend.uid} className="flex justify-between border-b-2 border-ink py-1.5 last:border-b-0">
        {friend.name}
        <button className="font-bold hover:text-miss" onClick={removeClickedACB} title="Remove friend">
          ✗
        </button>
      </li>
    );
  }
  const messageColor = props.status === "error" ? "text-miss" : props.status === "added" ? "text-hit" : "text-ink/60";

  return (
    <section className="panel flex flex-col gap-3">
      <h2 className="title text-xl">Friends</h2>
      <div>
        <p className="caps">Your code (tap to copy)</p>
        <button
          className="mt-1 w-full truncate border-3 border-ink bg-paper px-2 py-1.5 text-left text-xs hover:bg-mustard"
          onClick={copyClickedACB}
        >
          {props.codeCopied ? "Copied ✓" : props.friendCode}
        </button>
      </div>
      <form className="flex gap-2" onSubmit={formSubmittedACB}>
        <input name="friendCode" className="field py-1.5 text-sm" placeholder="Friend's code" />
        <button className="btn-main py-1.5" type="submit" disabled={props.status === "adding"}>
          Add
        </button>
      </form>
      {props.message && <p className={"text-sm font-bold " + messageColor}>{props.message}</p>}
      {props.friends.length === 0 ? (
        <p className="text-sm text-ink/60">No friends yet. Share your code!</p>
      ) : (
        <ul className="text-sm">{props.friends.map(renderFriendCB)}</ul>
      )}
    </section>
  );
}
