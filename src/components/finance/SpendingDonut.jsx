import { formatRupiah } from "@/lib/utils/currency";

export const TONE_COLORS = {
  orange: "#E83A2D",
  blue: "#176AC7",
  red: "#EF292F",
  teal: "#11BDBB",
  green: "#18B66B",
  navy: "#183B56",
  sky: "#16A9D8",
  charcoal: "#242424",
};

export function toneColor(tone) {
  return TONE_COLORS[tone] || TONE_COLORS.navy;
}

export default function SpendingDonut({ rows = [], total = 0 }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const activeRows = total > 0 ? rows.filter((row) => row.amount > 0) : [];
  const gap = activeRows.length > 1 ? 3 : 0;
  const segments = [];
  let cumulative = 0;
  for (const row of activeRows) {
    const rawLength = (row.amount / total) * circumference;
    const length = Math.max(rawLength - gap, 1);
    segments.push({ ...row, length, dashOffset: -cumulative });
    cumulative += rawLength;
  }

  return (
    <div className="spending-donut">
      <div className="donut" role="img" aria-label={`Total pengeluaran ${formatRupiah(total)}`}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="#EEF0F3" strokeWidth="13" />
          {segments.map((segment) => (
            <circle
              key={segment.categoryId}
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={toneColor(segment.tone)}
              strokeWidth="13"
              strokeLinecap="round"
              strokeDasharray={`${segment.length} ${circumference - segment.length}`}
              strokeDashoffset={segment.dashOffset}
              transform="rotate(-90 60 60)"
            />
          ))}
        </svg>
        <div className="donut__center">
          <span>Pengeluaran</span>
          <strong className="tabular">{formatRupiah(total)}</strong>
        </div>
      </div>

      <div className="spending-legend">
        {activeRows.length > 0 ? (
          activeRows.slice(0, 4).map((row) => (
            <div
              className="spending-legend__row"
              key={row.categoryId}
              title={`${row.label} · ${formatRupiah(row.amount)}`}
            >
              <span
                className="spending-legend__dot"
                style={{ backgroundColor: toneColor(row.tone) }}
                aria-hidden="true"
              />
              <span className="spending-legend__label">{row.label}</span>
              <span className="spending-legend__value tabular">{row.percent}%</span>
            </div>
          ))
        ) : (
          <p className="spending-legend__empty">Belum ada pengeluaran di bulan ini.</p>
        )}
      </div>
    </div>
  );
}
