// scratchCardView.jsx
// -----------------------------------------------------------------------------
// Daily bonus game 4: the SCRATCH CARD. A ticket covered in foil; scratch it
// with a finger or the mouse. The first scratch draws the result (onStart),
// and once about half the foil is gone the rest falls away (onDone).
// The foil is a <canvas>: scratching erases its pixels. That drawing is pure
// display work, so it lives here in the view (with a ref), not in the model.
// Props:
//   prize      -> { title, text, mood } once drawn, else null
//   canScratch -> a draw is left
//   done       -> the foil is gone
//   onStart(), onScratch() (for the sound), onDone()
// -----------------------------------------------------------------------------
import { useRef, useEffect } from "react";

const WIDTH = 320;
const HEIGHT = 150;
const BRUSH = 20; // radius of the scratch, in canvas pixels
const DONE_AT = 0.5; // share of foil scratched off before the rest falls away
const PRIZE_LOOK = { help: "text-hit", hurt: "text-miss", blank: "text-ink/50" };

function paintFoil(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#b9b3a6";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#a59e90"; // diagonal stripes, like foil
  for (let x = -HEIGHT; x < WIDTH; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, HEIGHT);
    ctx.lineTo(x + HEIGHT, 0);
    ctx.lineTo(x + HEIGHT + 6, 0);
    ctx.lineTo(x + 6, HEIGHT);
    ctx.fill();
  }
  ctx.fillStyle = "#111111";
  ctx.font = "bold 22px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText("SCRATCH HERE", WIDTH / 2, HEIGHT / 2 + 8);
}
// Share of the foil already scratched off (checks every 6th pixel).
function scratchedShare(canvas) {
  const pixels = canvas.getContext("2d").getImageData(0, 0, WIDTH, HEIGHT).data;
  let clear = 0;
  let total = 0;
  for (let i = 3; i < pixels.length; i += 4 * 6) {
    total++;
    if (pixels[i] === 0) clear++;
  }
  return clear / total;
}

export function ScratchCardView(props) {
  const canvasRef = useRef(null);
  const scratching = useRef(false);
  const strokes = useRef(0);

  // Paint fresh foil when the card is (re)shown.
  useEffect(function paintFoilACB() {
    if (canvasRef.current) paintFoil(canvasRef.current);
  }, []);

  function scratchAt(event) {
    const canvas = canvasRef.current;
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * WIDTH;
    const y = ((event.clientY - box.top) / box.height) * HEIGHT;
    const ctx = canvas.getContext("2d");
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, BRUSH, 0, Math.PI * 2);
    ctx.fill();
    strokes.current++;
    if (strokes.current % 6 === 0) props.onScratch();
    if (strokes.current % 10 === 0 && scratchedShare(canvas) >= DONE_AT) props.onDone();
  }
  function pointerDownACB(event) {
    if (!props.canScratch && !props.prize) return;
    if (!props.prize) props.onStart(); // the first scratch draws the prize
    scratching.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    scratchAt(event);
  }
  function pointerMoveACB(event) {
    if (scratching.current) scratchAt(event);
  }
  function pointerUpACB() {
    scratching.current = false;
  }

  return (
    <div className="flex h-60 flex-col items-center justify-center gap-3">
      <div className="relative w-full max-w-[20rem] border-3 border-ink bg-white shadow-[5px_5px_0_var(--color-ink)]" style={{ aspectRatio: WIDTH + " / " + HEIGHT }}>
        {/* the ticket under the foil */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 border-[6px] border-double border-ink/20 p-2 text-center">
          <p className="caps text-ink/50">Chef's ticket</p>
          {props.prize && (
            <>
              <p className={"text-2xl font-black uppercase leading-none " + PRIZE_LOOK[props.prize.mood]}>{props.prize.title}</p>
              <p className="text-xs text-ink/70">{props.prize.text}</p>
            </>
          )}
        </div>
        {/* the foil */}
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className={"absolute inset-0 h-full w-full touch-none transition-opacity duration-500 " + (props.done ? "pointer-events-none opacity-0" : "cursor-crosshair")}
          onPointerDown={pointerDownACB}
          onPointerMove={pointerMoveACB}
          onPointerUp={pointerUpACB}
          onPointerCancel={pointerUpACB}
          aria-label="Scratch card: drag over it to scratch"
          role="img"
        />
      </div>
      {!props.done && <p className="caps text-ink/60">{props.canScratch || props.prize ? "Scratch with your finger or mouse" : "No draws left today"}</p>}
    </div>
  );
}
