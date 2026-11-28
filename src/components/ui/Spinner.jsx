import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/format.js';

export default function Spinner({ className, label }) {
  return (
    <div className={cn('flex items-center justify-center gap-2 text-sm text-ink-500', className)}>
      <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
      {label ? <span>{label}</span> : null}
    </div>
  );
}

export function FullPageLoader({ label = 'Loading your workspace…' }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-50">
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-lg font-bold text-white shadow-soft">
          SQ
        </div>
        <Spinner label={label} />
      </div>
    </div>
  );
}

export function SectionLoader({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center py-16">
      <Spinner label={label} />
    </div>
  );
}
