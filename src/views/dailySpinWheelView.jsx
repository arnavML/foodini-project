
const SEGMENTS = [
  { label: "+$5", color: "#ffcf33" },
  { label: "FREE HINT", color: "#8ab4ff" },
  { label: "+$10", color: "#ff8b6a" },
  { label: "50% OFF", color: "#b9e6a5" },
  { label: "+$15", color: "#d7b7ff" },
  { label: "+$20", color: "#ffd1e5" },
];

export function DailySpinWheelView(props) {
  const angle = 360 / SEGMENTS.length;

  const wheelBackground = `conic-gradient(${SEGMENTS.map(
    (segment, index) =>
      `${segment.color} ${index * angle}deg ${(index + 1) * angle}deg`
  ).join(", ")})`;

  return (
    <section className="panel flex flex-col items-center gap-3">
      <div className="flex w-full items-center justify-between">
        <div>
          <p className="caps">Daily bonus</p>
          <h2 className="text-xl font-black uppercase">
            Spin the wheel!
          </h2>
        </div>

        <span className="border-2 border-ink bg-mustard px-2 py-1 text-xs font-black">
          {props.used ? "USED TODAY" : "1 FREE SPIN"}
        </span>
      </div>

      <div className="relative my-3 h-64 w-64 max-w-full">
        {/* Pointer */}
        <div className="absolute -top-3 left-1/2 z-20 -translate-x-1/2 text-3xl">
          ▼
        </div>

        {/* Wheel */}
        <div
          className="relative h-full w-full rounded-full border-[6px] border-ink shadow-[5px_5px_0_var(--color-ink)] transition-transform duration-[4200ms] ease-[cubic-bezier(.12,.75,.12,1)] will-change-transform"
          style={{
            background: wheelBackground,
            transform: `rotate(${props.rotation}deg)`,
          }}
        >
          {SEGMENTS.map((segment, index) => {
            const middleAngle = (index + 0.5) * angle;
            const radius = 30;

            const radians = (middleAngle * Math.PI) / 180;
            const x = 50 + radius * Math.sin(radians);
            const y = 50 - radius * Math.cos(radians);

            return (
              <span
                key={segment.label}
                className="absolute flex w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-center text-[11px] font-black leading-tight"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                }}
              >
                {segment.label}
              </span>
            );
          })}
        </div>

        {/* Center */}
        <div className="absolute left-1/2 top-1/2 z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-ink bg-white text-xs font-black">
          FOODINI
        </div>
      </div>

      {/* Winning reward - shown after animation */}
      {props.reward && !props.spinning && (
        <div className="w-full border-2 border-ink bg-mustard p-3 text-center">
          <p className="text-xs font-bold uppercase">YOU WON!</p>
          <p className="text-xl font-black">
            {props.reward.label}
          </p>
          <p className="text-sm">
            {props.reward.description}
          </p>
        </div>
      )}

      <button
        className="btn-main w-full"
        onClick={props.onSpin}
        disabled={props.used || props.spinning}
      >
        {props.spinning
          ? "SPINNING..."
          : props.used
            ? "COME BACK TOMORROW"
            : "SPIN NOW"}
      </button>

      <p className="text-xs text-ink/60">
        One free spin every day!
      </p>
    </section>
  );
}
