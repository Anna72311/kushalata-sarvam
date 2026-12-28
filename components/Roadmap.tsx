"use client";

import { useEffect, useRef, useState } from "react";

export type Milestone = { title: string; points: string[] };

const PATH =
  "M 40 380 C 150 380 170 300 260 300 S 350 400 440 360 S 530 230 610 250 S 730 220 790 140 S 850 80 880 60";

export default function Roadmap({ milestones }: { milestones: Milestone[] }) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const [pts, setPts] = useState<{ x: number; y: number }[]>([]);

  useEffect(() => {
    const p = pathRef.current;
    if (!p || milestones.length === 0) return;
    const len = p.getTotalLength();
    const n = milestones.length;
    const out: { x: number; y: number }[] = [];
    for (let i = 0; i < n; i++) {
      const t = Math.min(0.97, (i + 0.55) / (n + 0.1));
      const pt = p.getPointAtLength(len * t);
      out.push({ x: pt.x, y: pt.y });
    }
    setPts(out);
  }, [milestones]);

  return (
    <div className="roadmap-wrap">
      <svg viewBox="0 0 900 440" className="roadmap-svg" role="img" aria-label="Five-point learning plan roadmap">
        <path ref={pathRef} d={PATH} fill="none" stroke="#4b515a" strokeWidth="44" strokeLinecap="round" />
        <path d={PATH} fill="none" stroke="#ffffff" strokeWidth="3" strokeDasharray="14 16" />
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="24" fill="#2f5d8a" stroke="#ffffff" strokeWidth="4" />
            <text x={p.x} y={p.y + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="#ffffff">
              {String(i + 1).padStart(2, "0")}
            </text>
          </g>
        ))}
      </svg>

      {pts.map((p, i) => (
        <div
          key={i}
          className={"roadmap-label " + (i % 2 === 0 ? "above" : "below")}
          style={{ left: `${(p.x / 900) * 100}%`, top: `${(p.y / 440) * 100}%` }}
        >
          <div className="roadmap-num">{String(i + 1).padStart(2, "0")}</div>
          <div className="roadmap-title">{milestones[i].title}</div>
          <ul>
            {milestones[i].points.map((pt, j) => (
              <li key={j}>{pt}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
