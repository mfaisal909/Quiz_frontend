export default function LineChart({ data = [], formatLabel, valueSuffix = '' }) {
  if (!data.length) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-ink-400">
        No activity recorded yet.
      </div>
    );
  }

  const width = 640;
  const height = 260;
  const padding = { top: 20, right: 20, bottom: 36, left: 36 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const max = Math.max(...data.map((item) => Number(item.value) || 0), 1);
  const stepX = data.length > 1 ? chartWidth / (data.length - 1) : chartWidth;

  const points = data.map((item, index) => {
    const value = Number(item.value) || 0;
    return {
      x: padding.left + index * stepX,
      y: padding.top + chartHeight - (value / max) * chartHeight,
      value,
      label: item.label
    };
  });

  const linePath = points.map((point) => `${point.x},${point.y}`).join(' ');
  const areaPath = `${padding.left},${padding.top + chartHeight} ${linePath} ${
    padding.left + chartWidth
  },${padding.top + chartHeight}`;

  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-64 w-full" role="img" aria-label="Activity trend chart">
        <defs>
          <linearGradient id="lineArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#335bff" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#335bff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {gridLines.map((ratio) => {
          const y = padding.top + chartHeight - ratio * chartHeight;
          return (
            <g key={ratio}>
              <line
                x1={padding.left}
                x2={padding.left + chartWidth}
                y1={y}
                y2={y}
                stroke="#e6e9f2"
                strokeDasharray="4 6"
              />
              <text x={padding.left - 8} y={y + 4} textAnchor="end" className="fill-ink-400 text-[10px]">
                {Math.round(max * ratio)}
              </text>
            </g>
          );
        })}
        <polygon points={areaPath} fill="url(#lineArea)" />
        <polyline
          points={linePath}
          fill="none"
          stroke="#335bff"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((point) => (
          <g key={`${point.label}-${point.x}`}>
            <circle cx={point.x} cy={point.y} r="5" fill="#ffffff" stroke="#335bff" strokeWidth="3" />
            <title>{`${formatLabel ? formatLabel(point.label) : point.label}: ${point.value}${valueSuffix}`}</title>
          </g>
        ))}
        {points.map((point, index) => {
          const show = data.length <= 8 || index % Math.ceil(data.length / 7) === 0;
          if (!show) return null;
          return (
            <text
              key={`label-${point.x}`}
              x={point.x}
              y={height - 12}
              textAnchor="middle"
              className="fill-ink-400 text-[10px]"
            >
              {formatLabel ? formatLabel(point.label) : point.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
