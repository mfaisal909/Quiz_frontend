import { cn } from '../../utils/format.js';

const accents = {
  brand: 'bg-brand-50 text-brand-600 ring-brand-600/10',
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-600/10',
  amber: 'bg-amber-50 text-amber-600 ring-amber-600/10',
  rose: 'bg-rose-50 text-rose-600 ring-rose-600/10',
  violet: 'bg-violet-50 text-violet-600 ring-violet-600/10',
  ink: 'bg-ink-100 text-ink-600 ring-ink-600/10'
};

export default function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'brand',
  className,
  loading = false
}) {
  return (
    <div className={cn('rounded-2xl border border-ink-200/80 bg-white p-5 shadow-card', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">{label}</p>
          {loading ? (
            <div className="mt-2 h-8 w-20 animate-pulse rounded bg-ink-100" />
          ) : (
            <p className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-ink-900">
              {value}
            </p>
          )}
          {hint ? <p className="mt-1 text-xs text-ink-500">{hint}</p> : null}
        </div>
        {Icon ? (
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset', accents[accent])}>
            <Icon className="h-5 w-5" />
          </span>
        ) : null}
      </div>
    </div>
  );
}
