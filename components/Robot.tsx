type BotState = "idle" | "listening" | "thinking" | "speaking";

const LEFT = [14, 26, 40, 56, 34, 22, 12];
const RIGHT = [12, 22, 34, 56, 40, 26, 14];

export default function Robot({ state = "idle" }: { state?: BotState }) {
  return (
    <div className={"robot robot-" + state} aria-hidden="true">
      <svg viewBox="0 0 360 160" className="robot-svg" role="img" aria-label="Kuśalatā robot tutor">
        <defs>
          <linearGradient id="robotRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5aa9ff" />
            <stop offset="100%" stopColor="#b18cff" />
          </linearGradient>
          <radialGradient id="robotGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#eaf2ff" />
            <stop offset="100%" stopColor="#cfe0ff" />
          </radialGradient>
          <linearGradient id="robotWaveL" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
          <linearGradient id="robotWaveR" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>

        {LEFT.map((h, i) => (
          <rect
            key={"l" + i}
            className="wave-bar wave-l"
            style={{ animationDelay: `${i * 0.09}s` }}
            x={28 + i * 13}
            y={80 - h / 2}
            width="7"
            height={h}
            rx="3.5"
            fill="url(#robotWaveL)"
          />
        ))}
        {RIGHT.map((h, i) => (
          <rect
            key={"r" + i}
            className="wave-bar wave-r"
            style={{ animationDelay: `${i * 0.09}s` }}
            x={237 + i * 13}
            y={80 - h / 2}
            width="7"
            height={h}
            rx="3.5"
            fill="url(#robotWaveR)"
          />
        ))}

        <circle cx="180" cy="80" r="58" fill="url(#robotGlow)" stroke="url(#robotRing)" strokeWidth="5" className="robot-ring" />

        {/* antenna */}
        <line x1="180" y1="44" x2="180" y2="34" stroke="#5b6b8c" strokeWidth="3" strokeLinecap="round" />
        <circle cx="180" cy="30" r="5" fill="#b18cff" className="robot-antenna" />

        {/* ears */}
        <rect x="138" y="68" width="8" height="20" rx="4" fill="#7c9bd6" />
        <rect x="214" y="68" width="8" height="20" rx="4" fill="#7c9bd6" />

        {/* head */}
        <rect x="146" y="50" width="68" height="56" rx="20" fill="#ffffff" stroke="#3b4a6b" strokeWidth="3" />

        {/* face screen */}
        <rect x="158" y="62" width="44" height="30" rx="12" fill="#1b2a4a" />

        {/* eyes */}
        <circle cx="171" cy="75" r="4.5" fill="#8fd3ff" className="robot-eye" />
        <circle cx="189" cy="75" r="4.5" fill="#8fd3ff" className="robot-eye" />

        {/* smile */}
        <path d="M173 84 Q180 89 187 84" fill="none" stroke="#8fd3ff" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </div>
  );
}
