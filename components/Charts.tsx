export type BarDatum = { label: string; value: number | null };
export type PieDatum = { label: string; value: number; color: string };

export function BarChart({ data }: { data: BarDatum[] }) {
  return (
    <div className="bar-chart" role="img" aria-label="Accuracy by game">
      {data.map((d) => (
        <div className="bar-col" key={d.label}>
          <div className="bar-val">{d.value === null ? "–" : `${d.value}%`}</div>
          <div className="bar-track">
            <div className="bar-fill" style={{ height: `${d.value ?? 0}%` }} />
          </div>
          <div className="bar-label">{d.label}</div>
        </div>
      ))}
    </div>
  );
}

export function DonutChart({ data }: { data: PieDatum[] }) {
  const total = data.reduce((n, d) => n + d.value, 0);
  const R = 56;
  const C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 160 160" className="donut" role="img" aria-label="Questions tried by game">
        <circle cx="80" cy="80" r={R} fill="none" stroke="#e6e9ee" strokeWidth="26" />
        {total > 0 &&
          data.map((d) => {
            const len = (d.value / total) * C;
            const el = (
              <circle
                key={d.label}
                cx="80"
                cy="80"
                r={R}
                fill="none"
                stroke={d.color}
                strokeWidth="26"
                strokeDasharray={`${len} ${C - len}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 80 80)"
              />
            );
            offset += len;
            return el;
          })}
        <text x="80" y="78" textAnchor="middle" className="donut-total">
          {total}
        </text>
        <text x="80" y="96" textAnchor="middle" className="donut-sub">
          tries
        </text>
      </svg>

      <ul className="donut-legend">
        {data.map((d) => (
          <li key={d.label}>
            <span className="dot" style={{ background: d.color }} />
            {d.label} <b>{d.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
