// scratchCardView.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// Mystery tile show: the SCRATCH CARD, a paper ticket with a silver foil window.
// The prize lies under the foil. The foil is a <canvas>: a drawing made of
// pixels, and scratching erases them. The first scratch draws the prize
// (onStart), and when half the foil is gone the rest fades away (onDone).
// Props:
//   prize  -> { title, text, mood } once drawn, else null
//   serial -> the ticket's number, e.g. "261222"
//   done   -> the foil is gone
//   onStart(), onScratch() (for the sound), onDone()
// -----------------------------------------------------------------------------
import { useRef, useEffect } from "react";

const WIDTH = 472; // the foil in canvas pixels (shown half as big, so it is sharp)
const HEIGHT = 192;
const BRUSH = 52; // how wide a scratch is
const DONE_AT = 0.5; // the share of the foil that must be gone
// The colour of the prize text, by mood.
const PRIZE_LOOK = { help: "text-hit", hurt: "text-miss", blank: "text-ink/65" };

// Draws the silver foil: shiny metal, a pattern of coins, and the text.
function paintFoil(canvas) {
  const pen = canvas.getContext("2d");
  const metal = pen.createLinearGradient(0, 0, WIDTH, HEIGHT);
  metal.addColorStop(0, "#c9c6bf");
  metal.addColorStop(0.3, "#ecebe6");
  metal.addColorStop(0.5, "#aeaaa1");
  metal.addColorStop(0.7, "#e2e0da");
  metal.addColorStop(1, "#9f9b92");
  pen.fillStyle = metal;
  pen.fillRect(0, 0, WIDTH, HEIGHT);

  pen.strokeStyle = "rgba(255, 255, 255, 0.6)";
  pen.lineWidth = 2;
  for (let x = 28; x < WIDTH; x += 52) {
    for (const y of [28, HEIGHT - 28]) {
      pen.beginPath();
      pen.arc(x, y, 12, 0, 2 * Math.PI);
      pen.stroke();
    }
  }
  pen.font = "900 34px ui-monospace, 'Cascadia Mono', Menlo, monospace";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillStyle = "#4b4740";
  pen.fillText("SCRATCH HERE", WIDTH / 2, HEIGHT / 2);
}
// The share of the foil that is gone, 0 to 1. Every pixel is 4 numbers (red,
// green, blue, and how solid it is: 0 = erased). We look at every 10th pixel.
function shareGone(canvas) {
  const numbers = canvas.getContext("2d").getImageData(0, 0, WIDTH, HEIGHT).data;
  let gone = 0;
  let checked = 0;
  for (let i = 3; i < numbers.length; i += 4 * 10) {
    checked++;
    if (numbers[i] === 0) gone++;
  }
  return gone / checked;
}

export function ScratchCardView(props) {
  // useRef: values that must survive a re-render but don't cause one.
  const canvasRef = useRef(null); // the <canvas> element
  const lastPoint = useRef(null); // where the finger was, or null when it isn't down
  const moves = useRef(0);

  function paintFoilACB() {
    paintFoil(canvasRef.current);
  }
  useEffect(paintFoilACB, []); // once, when the card appears

  // Where on the canvas the finger or mouse is.
  function pointOf(event) {
    const box = canvasRef.current.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * WIDTH,
      y: ((event.clientY - box.top) / box.height) * HEIGHT,
    };
  }
  function pointerDownACB(event) {
    if (!props.prize) props.onStart(); // the first scratch draws the prize
    lastPoint.current = pointOf(event);
    event.currentTarget.setPointerCapture(event.pointerId); // keep following it outside the card
  }
  function pointerMoveACB(event) {
    if (!lastPoint.current || props.done) return; // not scratching
    const point = pointOf(event);
    const pen = canvasRef.current.getContext("2d");
    pen.globalCompositeOperation = "destination-out"; // drawing now erases
    pen.strokeStyle = "#000000"; // any solid colour erases completely
    pen.lineCap = "round";
    pen.lineWidth = BRUSH;
    pen.beginPath();
    pen.moveTo(lastPoint.current.x, lastPoint.current.y);
    pen.lineTo(point.x, point.y);
    pen.stroke();
    lastPoint.current = point;

    moves.current++;
    if (moves.current % 4 !== 0) return; // the sound and the check: every 4th move is enough
    props.onScratch();
    if (shareGone(canvasRef.current) >= DONE_AT) props.onDone();
  }
  function pointerUpACB() {
    lastPoint.current = null;
  }

  return (
    <div className="mystery-zoom flex h-60 flex-col items-center justify-center gap-3">
      {/* the ticket: a stub on the left, torn off along the dotted line */}
      <div className="flex w-full max-w-[21rem] border-3 border-ink bg-[#fffaf0] shadow-[5px_5px_0_var(--color-ink)]">
        <div className="flex w-10 shrink-0 flex-col items-center justify-between border-r-2 border-dashed border-ink/40 bg-mustard py-2">
          <span className="text-[9px] font-black">★</span>
          <span className="text-[9px] font-black uppercase tracking-[0.2em] [writing-mode:vertical-rl] rotate-180">Foodini</span>
          <span className="text-[9px] font-black">★</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-2">
          <div className="flex items-baseline justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest">Chef's ticket</span>
            <span className="text-[9px] font-bold text-ink/65">No. {props.serial}</span>
          </div>
          {/* the window: the prize, under the foil */}
          <div className="relative w-full border-2 border-ink" style={{ aspectRatio: WIDTH + " / " + HEIGHT }}>
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-[repeating-linear-gradient(-45deg,#fff8e6_0_6px,#fff2cc_6px_12px)] p-1 text-center">
              {props.prize && (
                <>
                  <p className={"text-2xl font-black uppercase leading-none " + PRIZE_LOOK[props.prize.mood] + (props.done ? " animate-pop" : "")}>
                    {props.prize.title}
                  </p>
                  <p className="text-[11px] leading-tight text-ink/70">{props.prize.text}</p>
                </>
              )}
            </div>
            <canvas
              ref={canvasRef}
              width={WIDTH}
              height={HEIGHT}
              className={
                "absolute inset-0 h-full w-full touch-none transition-[opacity,transform] duration-500 " +
                (props.done ? "pointer-events-none translate-y-2 opacity-0" : "cursor-crosshair")
              }
              onPointerDown={pointerDownACB}
              onPointerMove={pointerMoveACB}
              onPointerUp={pointerUpACB}
              onPointerCancel={pointerUpACB}
              aria-label="Scratch card: drag over it to scratch"
              role="img"
            />
          </div>
          <p className="text-[8px] uppercase tracking-wider text-ink/65">One prize per ticket · Today only · Scratch gently</p>
        </div>
      </div>
      <p className={"caps text-ink/70 " + (props.done ? "invisible" : "")}>
        Scratch with your finger or mouse
      </p>
    </div>
  );
}
