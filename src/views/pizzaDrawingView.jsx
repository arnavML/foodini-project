// pizzaDrawingView.jsx
// -----------------------------------------------------------------------------
// The pizza of the wheel, drawn as SVG shapes around the point (0, 0): crust,
// sauce, cheese and the toppings of every slice. Only a drawing: the cuts, the
// prize tags and the turning are in pizzaWheelView.jsx.
// Props:
//   sliceCount -> 12
// -----------------------------------------------------------------------------
// The colours of the pizza.
const CRUST = "#d38f45";
const CRUST_LIGHT = "#e6ad62";
const TOAST = "#a8642a";
const SAUCE = "#c23b22";
const CHEESE = "#f4c64e";
export const CHEESE_LIGHT = "#fadf86";
const CHEESE_BROWN = "#df9f36";
const PEPPERONI = "#b3362a";
const PEPPERONI_DARK = "#86251c";
const BASIL = "#3d7a38";
const OLIVE = "#2a2a2a";
const MUSHROOM = "#efe1c6";
const MUSHROOM_DARK = "#b89b72";

// A point "radius" away from the centre, at "degrees" clockwise from the top.
export function polar(radius, degrees) {
  const radians = (degrees * Math.PI) / 180;
  return { x: radius * Math.sin(radians), y: -radius * Math.cos(radians) };
}
// A number from 0 up to 1 that looks random but is always the same for the same
// n, so the pizza looks hand-made and never changes.
function wobble(n) {
  const x = Math.abs(Math.sin(n * 12.9) * 1000);
  return x - Math.floor(x);
}
// A slightly bumpy circle, as the points of an SVG polygon.
function bumpyCircle(radius, bump) {
  const points = [];
  for (let degrees = 0; degrees < 360; degrees += 4) {
    const p = polar(radius + bump * Math.sin(degrees * 0.2 + radius), degrees);
    points.push(p.x.toFixed(1) + "," + p.y.toFixed(1));
  }
  return points.join(" ");
}
// Moves a topping to its place and turns it.
function placeAt(spot, turn) {
  return "translate(" + spot.x + " " + spot.y + ") rotate(" + turn + ")";
}
// A list of the numbers 0, 1, 2 ... to map over.
export function numbersTo(count) {
  return [...Array(count).keys()];
}

// A darker, toasted spot on the crust.
function renderToastCB(n) {
  const degrees = n * 11 + wobble(n) * 9;
  return <ellipse key={n} rx={2.2 + wobble(n + 0.6) * 1.8} ry="1.3" fill={TOAST} opacity="0.55" transform={placeAt(polar(95, degrees), degrees)} />;
}
// A lighter or browner spot in the cheese.
function renderCheeseSpotCB(n) {
  const spot = polar(8 + wobble(n + 11) * 66, wobble(n + 10) * 360);
  return <ellipse key={n} rx={4 + wobble(n + 13) * 4} ry="3" fill={n % 3 === 0 ? CHEESE_BROWN : CHEESE_LIGHT} opacity="0.6" transform={placeAt(spot, n * 40)} />;
}
// One slice of pepperoni. Props: spot = { x, y }, size (its radius), turn (degrees)
function Pepperoni(props) {
  return (
    <g transform={placeAt(props.spot, props.turn)}>
      <circle r={props.size} fill={PEPPERONI} stroke={PEPPERONI_DARK} strokeWidth="1.1" />
      <circle cx="-2.4" cy="-1.6" r="1.2" fill={PEPPERONI_DARK} />
      <circle cx="2.2" cy="2" r="1" fill={PEPPERONI_DARK} />
      <circle cx="1.6" cy="-3" r="0.8" fill={PEPPERONI_DARK} />
      <ellipse cx="-2" cy="-3.8" rx="2.8" ry="1" fill="#ffffff" opacity="0.18" />
    </g>
  );
}

export function PizzaDrawing(props) {
  const sliceDegrees = 360 / props.sliceCount;

  // Every slice has two pepperoni and an olive, some have basil or a mushroom.
  // They lie beside the middle of the slice, where the prize tag is, on
  // alternating sides: "aside" is how many degrees from the middle.
  function renderToppingsCB(index) {
    const middle = (index + 0.5) * sliceDegrees;
    const side = index % 2 === 0 ? 1 : -1;
    const turn = wobble(index + 0.7) * 360;
    function spot(radius, aside) {
      return polar(radius + wobble(index + radius) * 6 - 3, middle + side * aside);
    }
    return (
      <g key={index}>
        <Pepperoni spot={spot(64, -6.5)} size={8} turn={turn} />
        <Pepperoni spot={spot(42, 3.5)} size={7} turn={turn + 90} />
        <ellipse rx="3.3" ry="2.9" fill="none" stroke={OLIVE} strokeWidth="1.9" transform={placeAt(spot(36, -7), turn)} />
        {index % 3 === 1 && (
          <path d="M-5 0 a5 4.2 0 0 1 10 0 h-3 v3.5 h-4 v-3.5 Z" fill={MUSHROOM} stroke={MUSHROOM_DARK} strokeWidth="0.8" transform={placeAt(spot(71, 9), turn)} />
        )}
        {index % 2 === 0 && (
          <g transform={placeAt(spot(72, 9), turn)}>
            <ellipse rx="5.5" ry="2.5" fill={BASIL} />
            <path d="M-5 0 H4.5" stroke="#2c5c29" strokeWidth="0.6" />
          </g>
        )}
      </g>
    );
  }
  return (
    <>
      <polygon points={bumpyCircle(98, 0.7)} fill={CRUST} stroke="#111111" strokeWidth="2.5" strokeLinejoin="round" />
      <polygon points={bumpyCircle(91.5, 0.6)} fill={CRUST_LIGHT} />
      {numbersTo(33).map(renderToastCB)}
      <polygon points={bumpyCircle(85, 0.7)} fill={SAUCE} />
      <polygon points={bumpyCircle(80, 1.1)} fill={CHEESE} />
      {numbersTo(22).map(renderCheeseSpotCB)}
      {numbersTo(props.sliceCount).map(renderToppingsCB)}
    </>
  );
}
