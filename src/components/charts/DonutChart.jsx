import { formatNumber } from '../../utils/format.js';

export default function DonutChart({
  segments = [],
  centerLabel,
  centerValue,
  size = 168
}) {
  const total = segments.reduce((sum, segment) => sum + (Number(segment.value) || 0), 0);

  if (!total) {
    return (
      <div className="flex h-44 items-center justify-center text-sm text-ink-400">No data yet.</div>
    );
  }

  let cursor = 0;
  const stops = segments.map((segment) => {
    const value = Number(segment.value) || 0;
    const start = (cursor / total) * 100;
    cursor += value;
    const end = (cursor / total) * 100;
    return `${segment.color} ${start}% ${end}%`;
  });

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center">
      <div
        className="relative shrink-0 rounded-full"
        style={{
          width: size,
          height: size,
          background: `conic-gradient(${stops.join(', ')})`
        }}
      >
        <div className="absolute inset-[18px] flex flex-col items-center justify-center rounded-full bg-white text-center">
          <span className="font-display text-2xl font-extrabold text-ink-900">
            {centerValue ?? formatNumber(total)}
          </span>
          {centerLabel ? <span className="mt-0.5 text-xs text-ink-500">{centerLabel}</span> : null}
        </div>
      </div>
      <div className="w-full space-y-2.5">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm text-ink-600">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: segment.color }} />
              {segment.label}
            </span>
            <span className="text-sm font-semibold text-ink-900">
              {formatNumber(segment.value)}
              <span className="ml-1 text-xs font-normal text-ink-400">
                ({Math.round(((Number(segment.value) || 0) / total) * 100)}%)
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
