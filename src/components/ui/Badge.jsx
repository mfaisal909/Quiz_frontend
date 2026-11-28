import { cn } from '../../utils/format.js';

const tones = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  warning: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  danger: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  info: 'bg-brand-50 text-brand-700 ring-brand-600/15',
  neutral: 'bg-ink-100 text-ink-600 ring-ink-500/15',
  purple: 'bg-violet-50 text-violet-700 ring-violet-600/15'
};

const dotTones = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  info: 'bg-brand-500',
  neutral: 'bg-ink-400',
  purple: 'bg-violet-500'
};

export default function Badge({ tone = 'neutral', dot = false, className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset',
        tones[tone] || tones.neutral,
        className
      )}
    >
      {dot ? <span className={cn('h-1.5 w-1.5 rounded-full', dotTones[tone] || dotTones.neutral)} /> : null}
      {children}
    </span>
  );
}
