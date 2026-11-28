import { cn } from '../../utils/format.js';

const tones = {
  brand: 'from-brand-500 to-brand-400',
  emerald: 'from-emerald-500 to-emerald-400',
  amber: 'from-amber-500 to-amber-400',
  rose: 'from-rose-500 to-rose-400',
  violet: 'from-violet-500 to-violet-400'
};

export default function BarChart({ data = [], emptyLabel = 'No data available yet.' }) {
  const max = Math.max(...data.map((item) => Number(item.value) || 0), 1);

  if (!data.length) {
    return (
      <div className="flex h-44 items-center justify-center text-sm text-ink-400">{emptyLabel}</div>
    );
  }

  return (
    <div className="space-y-3.5">
      {data.map((item) => {
        const value = Number(item.value) || 0;
        const width = Math.max(2, (value / max) * 100);
        return (
          <div key={item.label}>
            <div className="mb-1 flex items-center justify-between gap-3">
              <span className="truncate text-sm font-medium text-ink-700">{item.label}</span>
              <span className="shrink-0 text-xs font-semibold text-ink-500">{item.display ?? value}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-ink-100">
              <div
                className={cn(
                  'h-full rounded-full bg-gradient-to-r transition-all duration-700',
                  tones[item.tone] || tones.brand
                )}
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
