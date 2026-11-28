import { cn } from '../../utils/format.js';

const tones = {
  brand: 'bg-brand-600',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  violet: 'bg-violet-500'
};

export default function ProgressBar({ value = 0, tone = 'brand', className, height = 'h-2' }) {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-ink-100', height, className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-500', tones[tone] || tones.brand)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
