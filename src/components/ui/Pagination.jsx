import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button.jsx';

export default function Pagination({ page = 1, pages = 1, onChange }) {
  if (pages <= 1) return null;

  return (
    <div className="flex items-center justify-between gap-3 border-t border-ink-100 px-5 py-3.5">
      <p className="text-xs text-ink-500">
        Page <span className="font-semibold text-ink-700">{page}</span> of{' '}
        <span className="font-semibold text-ink-700">{pages}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          icon={ChevronLeft}
          disabled={page <= 1}
          onClick={() => onChange?.(page - 1)}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          iconRight={ChevronRight}
          disabled={page >= pages}
          onClick={() => onChange?.(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
