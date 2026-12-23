// priceScaleView.jsx
// Main contributor: Arnav
// -----------------------------------------------------------------------------
// The price colours: five clearly different colours from cheap to expensive,
// and the bar that explains them in How to play.
//
//   PRICE_COLORS[level] -> the colour class of a price (level: see priceLevel)
//
// Props of PriceScaleView: texts -> ["Under $4", "$4+", ...], one per colour
// -----------------------------------------------------------------------------
export const PRICE_COLORS = ["bg-price-1", "bg-price-2", "bg-price-3", "bg-price-4", "bg-price-5"];

export function PriceScaleView(props) {
  function renderStepCB(text, level) {
    return (
      <li key={text} className={"grow basis-0 whitespace-nowrap border-l-2 border-ink py-0.5 first:border-l-0 " + PRICE_COLORS[level]}>
        {text}
      </li>
    );
  }
  return (
    <ul className="flex border-2 border-ink text-center text-[10px] font-black uppercase" aria-label="Card prices, from cheap to expensive">
      {props.texts.map(renderStepCB)}
    </ul>
  );
}
