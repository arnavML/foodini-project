// pizzaServerView.jsx
// Main contributor: Radoa Ahmed
// -----------------------------------------------------------------------------
// The wheel's pointer: a pizza server, drawn as an SVG. Only a drawing.
// Props:
//   tilt   -> how far a peg pushes it aside, in degrees
//   smooth -> it swings back slowly (the wheel has stopped) instead of snapping
// -----------------------------------------------------------------------------
export function PizzaServerView(props) {
  return (
    <svg
      viewBox="0 0 40 64"
      className="absolute -top-[14.5%] left-1/2 -ml-[6%] h-[21%] w-[12%] overflow-visible"
      style={{
        transform: "rotate(" + props.tilt + "deg)",
        transformOrigin: "50% 15%",
        transition: props.smooth ? "transform 0.6s ease-out 0.3s" : "transform 0.05s",
      }}
      aria-hidden="true"
    >
      {/* A steel pizza server, seen from above. Its neck is cranked: from
          the handle it drops down, then runs flat into the blade, so the
          handle is up in the air (long, soft shadow) and the blade lies
          low on the pizza (short shadow, its thickness shows). */}
      <defs>
        <linearGradient id="server-steel" x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#fbfbf9"/>
          <stop offset="0.35" stopColor="#dcdcd8"/>
          <stop offset="0.7" stopColor="#b9b9b4"/>
          <stop offset="1" stopColor="#8d8d88"/>
        </linearGradient>
        <linearGradient id="server-edge" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#77776f"/>
          <stop offset="1" stopColor="#4a4a45"/>
        </linearGradient>
        <linearGradient id="server-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7a4520"/>
          <stop offset="0.28" stopColor="#c98a4c"/>
          <stop offset="0.45" stopColor="#e0a566"/>
          <stop offset="0.7" stopColor="#a8652f"/>
          <stop offset="1" stopColor="#5a3016"/>
        </linearGradient>
        <linearGradient id="server-chrome" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9a9a95"/>
          <stop offset="0.3" stopColor="#ffffff"/>
          <stop offset="0.6" stopColor="#c4c4bf"/>
          <stop offset="1" stopColor="#6f6f6a"/>
        </linearGradient>
        <linearGradient id="server-riser" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9e9e5"/>
          <stop offset="1" stopColor="#6c6c66"/>
        </linearGradient>
        <filter id="server-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.4"/>
        </filter>
      </defs>
      {/* shadows on the pizza: the blade lies low (short shadow), the handle is high (long shadow) */}
      <path d="M6.5 26 Q20 23.6 33.5 26 Q37.6 26.7 36.6 30.2 C33.4 40 26.4 51.5 21.4 60.6 Q20 63.2 18.6 60.6 C13.6 51.5 6.6 40 3.4 30.2 Q2.4 26.7 6.5 26 Z" transform="translate(1.6 2.2)" fill="#000" opacity="0.35" filter="url(#server-soft)"/>
      <path d="M20 0.8 C24.2 0.8 25.2 2.5 25 6 L24.2 18 H15.8 L15 6 C14.8 2.5 15.8 0.8 20 0.8 Z" transform="translate(5 9)" fill="#000" opacity="0.3" filter="url(#server-soft)"/>
      {/* the blade, with its thickness showing along the lower edge */}
      <path d="M6.5 26 Q20 23.6 33.5 26 Q37.6 26.7 36.6 30.2 C33.4 40 26.4 51.5 21.4 60.6 Q20 63.2 18.6 60.6 C13.6 51.5 6.6 40 3.4 30.2 Q2.4 26.7 6.5 26 Z" transform="translate(0.7 1.1)" fill="url(#server-edge)" stroke="#111" strokeWidth="1.1" strokeLinejoin="round"/>
      <path d="M6.5 26 Q20 23.6 33.5 26 Q37.6 26.7 36.6 30.2 C33.4 40 26.4 51.5 21.4 60.6 Q20 63.2 18.6 60.6 C13.6 51.5 6.6 40 3.4 30.2 Q2.4 26.7 6.5 26 Z" fill="url(#server-steel)" stroke="#111" strokeWidth="1.1" strokeLinejoin="round"/>
      <path d="M8 28 Q20 26.2 32 28" stroke="#ffffff" strokeWidth="0.9" fill="none" opacity="0.9"/>
      <path d="M10.5 31 Q14.5 41 18.8 51" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.7"/>
      <path d="M13.3 31.5 Q15.8 37.5 17.8 42" stroke="#ffffff" strokeWidth="0.8" strokeLinecap="round" opacity="0.55"/>
      {/* the neck: a flat foot riveted to the blade, the bend that rises up, and the arm into the handle */}
      <path d="M16.4 25.4 H23.6 L23.1 30.4 Q20 31.4 16.9 30.4 Z" fill="url(#server-chrome)" stroke="#111" strokeWidth="0.9" strokeLinejoin="round"/>
      <circle cx="18.2" cy="28.4" r="0.85" fill="#5c5c57" stroke="#111" strokeWidth="0.4"/>
      <circle cx="21.8" cy="28.4" r="0.85" fill="#5c5c57" stroke="#111" strokeWidth="0.4"/>
      <path d="M17.4 19.6 H22.6 L23.4 25.8 Q20 26.8 16.6 25.8 Z" fill="url(#server-riser)" stroke="#111" strokeWidth="0.9" strokeLinejoin="round"/>
      <path d="M17 25.6 Q20 26.5 23 25.6" stroke="#ffffff" strokeWidth="0.6" fill="none" opacity="0.8"/>
      {/* the handle, up in the air: a round wooden grip with a metal ferrule */}
      <rect x="15.2" y="16.2" width="9.6" height="4" rx="1.2" fill="url(#server-chrome)" stroke="#111" strokeWidth="0.9"/>
      <path d="M20 0.6 C24.4 0.6 25.4 2.4 25.2 6 L24.4 16.6 H15.6 L14.8 6 C14.6 2.4 15.6 0.6 20 0.6 Z" fill="url(#server-wood)" stroke="#111" strokeWidth="1"/>
      <path d="M17.6 3 Q17.4 9 17.9 15" stroke="#f1c48f" strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.85"/>
      <path d="M21.8 3.5 Q22.5 9 21.9 15.5 M23.2 5 Q23.6 9.5 23.1 14" stroke="#4d2810" strokeWidth="0.4" fill="none" opacity="0.6"/>
      <circle cx="20" cy="3.6" r="1.25" fill="#f3efe6" stroke="#111" strokeWidth="0.7"/>
    </svg>
  );
}
