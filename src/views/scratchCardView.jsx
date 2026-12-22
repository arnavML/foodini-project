// scratchCardView.jsx
// -----------------------------------------------------------------------------
// Mystery tile show: the SCRATCH CARD. A paper lottery ticket (a stub with a
// perforated edge, a serial number) with a silver foil window. Scratch the
// foil with a finger or the mouse: it comes off in rough strokes and little
// flakes fall off. The first scratch draws the result (onStart), and once
// about half the foil is gone the rest falls away (onDone).
// The foil is a <canvas>: scratching erases its pixels. That drawing is pure
// display work, so it lives here in the view (with refs), not in the model.
// Props:
//   prize      -> { title, text, mood } once drawn, else null
//   canScratch -> a draw is left
//   done       -> the foil is gone
//   serial     -> the ticket's number, e.g. "0421"
//   onStart(), onScratch(speed 0..1) (for the sound), onDone()
// -----------------------------------------------------------------------------
import { useRef, useEffect, useState } from "react";

const WIDTH = 236; // the foil window, in canvas units (drawn at 2x for sharpness)
const HEIGHT = 96;
const SHARP = 2;
const BRUSH = 13; // half the width of a scratch
const DONE_AT = 0.5; // share of foil scratched off before the rest falls away
const SOUND_EVERY_MS = 45;
const MAX_FLAKES = 26;
const PRIZE_LOOK = { help: "text-hit", hurt: "text-miss", blank: "text-ink/65" };

function paintFoil(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  // brushed silver: a diagonal metal gradient...
  const metal = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  metal.addColorStop(0, "#c9c6bf");
  metal.addColorStop(0.3, "#ecebe6");
  metal.addColorStop(0.5, "#aeaaa1");
  metal.addColorStop(0.72, "#e2e0da");
  metal.addColorStop(1, "#9f9b92");
  ctx.fillStyle = metal;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // ...fine brushed lines...
  for (let y = 0; y < HEIGHT; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(0, y, WIDTH, 1);
  }
  // ...and a grain of tiny light and dark dots (the same every time)
  for (let i = 0; i < 900; i++) {
    const x = (i * 97.13) % WIDTH;
    const y = (i * 41.77) % HEIGHT;
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.5)" : "rgba(60,55,45,0.18)";
    ctx.fillRect(x, y, 0.8, 0.8);
  }
  // a pattern of small coins pressed into the foil
  ctx.lineWidth = 1;
  for (let x = 14; x < WIDTH; x += 28) {
    for (let y = 14; y < HEIGHT; y += 28) {
      if (Math.abs(y - HEIGHT / 2) < 16 && x > 34 && x < WIDTH - 34) continue; // keep the label clear
      ctx.beginPath();
      ctx.arc(x + ((y / 28) % 2) * 14, y, 6, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + ((y / 28) % 2) * 14 + 0.8, y + 0.8, 6, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(0,0,0,0.12)";
      ctx.stroke();
    }
  }
  // the label, pressed in: a light edge under dark letters
  ctx.font = "900 17px ui-monospace, 'Cascadia Mono', Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText("SCRATCH HERE", WIDTH / 2 + 1, HEIGHT / 2 + 1);
  ctx.fillStyle = "#4b4740";
  ctx.fillText("SCRATCH HERE", WIDTH / 2, HEIGHT / 2);
}
// Share of the foil already scratched off (checks every 8th pixel).
function scratchedShare(canvas) {
  const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
  let clear = 0;
  let total = 0;
  for (let i = 3; i < pixels.length; i += 4 * 8) {
    total++;
    if (pixels[i] === 0) clear++;
  }
  return clear / total;
}

export function ScratchCardView(props) {
  const canvasRef = useRef(null);
  const scratching = useRef(false);
  const last = useRef(null); // the previous point of this stroke
  const strokes = useRef(0);
  const lastSound = useRef(0);
  const flakeCount = useRef(0);
  // Foil flakes falling off: display only, so plain component state.
  const [flakes, setFlakes] = useState([]);

  // Paint fresh foil when the card is (re)shown.
  useEffect(function paintFoilACB() {
    if (canvasRef.current) paintFoil(canvasRef.current);
  }, []);

  function addFlakes(x, y, speed) {
    const made = [];
    const count = 1 + Math.round(speed * 2);
    for (let i = 0; i < count; i++) {
      flakeCount.current++;
      made.push({
        id: flakeCount.current,
        x: (x / WIDTH) * 100,
        y: (y / HEIGHT) * 100,
        dx: (Math.random() - 0.5) * 40,
        fall: 30 + Math.random() * 40,
        turn: (Math.random() - 0.5) * 720,
        size: 2 + Math.random() * 4,
      });
    }
    setFlakes(function keepNewestCB(current) {
      return [...current, ...made].slice(-MAX_FLAKES);
    });
  }
  function flakeGoneACB(event) {
    const id = Number(event.currentTarget.dataset.id);
    setFlakes(function withoutCB(current) {
      return current.filter(function otherCB(flake) {
        return flake.id !== id;
      });
    });
  }

  function scratchAt(event) {
    const canvas = canvasRef.current;
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * WIDTH;
    const y = ((event.clientY - box.top) / box.height) * HEIGHT;
    const from = last.current || { x, y };
    const distance = Math.hypot(x - from.x, y - from.y);
    const ctx = canvas.getContext("2d");
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "#000"; // fully opaque: erases the foil completely
    ctx.fillStyle = "#000";
    // a stroke from the last point, so fast moves leave no gaps...
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = BRUSH * 2;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(x + 0.01, y);
    ctx.stroke();
    // ...with ragged edges, like real foil
    for (let i = 0; i < 4; i++) {
      const angle = Math.random() * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * BRUSH, y + Math.sin(angle) * BRUSH, 1.5 + Math.random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    last.current = { x, y };
    strokes.current++;

    const speed = Math.min(1, distance / 18);
    const now = performance.now();
    if (now - lastSound.current > SOUND_EVERY_MS && distance > 1) {
      lastSound.current = now;
      props.onScratch(speed);
      addFlakes(x, y, speed);
    }
    if (strokes.current % 8 === 0 && scratchedShare(canvas) >= DONE_AT) props.onDone();
  }
  function pointerDownACB(event) {
    if (!props.canScratch && !props.prize) return;
    if (!props.prize) props.onStart(); // the first scratch draws the prize
    scratching.current = true;
    last.current = null;
    event.currentTarget.setPointerCapture(event.pointerId);
    scratchAt(event);
  }
  function pointerMoveACB(event) {
    if (scratching.current) scratchAt(event);
  }
  function pointerUpACB() {
    scratching.current = false;
    last.current = null;
  }
  function renderFlakeCB(flake) {
    return (
      <span
        key={flake.id}
        data-id={flake.id}
        onAnimationEnd={flakeGoneACB}
        className="pointer-events-none absolute z-20 bg-[#bdb9b0] shadow-[0.5px_0.5px_0_rgba(0,0,0,0.35)]"
        style={{
          left: flake.x + "%",
          top: flake.y + "%",
          width: flake.size,
          height: flake.size * 0.7,
          "--dx": flake.dx + "px",
          "--fall": flake.fall + "px",
          "--turn": flake.turn + "deg",
          animation: "foil-flake 0.6s ease-in both",
        }}
      />
    );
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
              width={WIDTH * SHARP}
              height={HEIGHT * SHARP}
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
            {flakes.map(renderFlakeCB)}
          </div>
          <p className="text-[8px] uppercase tracking-wider text-ink/65">One prize per ticket · Today only · Scratch gently</p>
        </div>
      </div>
      <p className={"caps text-ink/70 " + (props.done ? "invisible" : "")}>
        {props.canScratch || props.prize ? "Scratch with your finger or mouse" : "No draws left today"}
      </p>
    </div>
  );
}
