// backToDishView.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// The small button in the corner of the drink board that goes back to the dish.
// Props: onBack()
// -----------------------------------------------------------------------------
export function BackToDishView(props) {
  function backClickedACB() {
    props.onBack();
  }
  return (
    <button className="btn-plain px-2 text-sm whitespace-nowrap" onClick={backClickedACB}>
      ← Dish
    </button>
  );
}
