import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays } from 'lucide-react';
import Badge from './ui/Badge.jsx';
import Button from './ui/Button.jsx';
import { availabilityMeta, formatDateTime } from '../utils/format.js';

export default function StudentQuizSearchResult({ quiz }) {
  const navigate = useNavigate();
  const availability = availabilityMeta[quiz.availability] || availabilityMeta.draft;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-ink-200/80 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-soft">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={availability.tone} dot>
          {availability.label}
        </Badge>
        <Badge tone="info">{quiz.subjectName || quiz.subject}</Badge>
      </div>

      <h3 className="mt-3 font-display text-lg font-bold leading-snug text-ink-900">{quiz.title}</h3>
      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-500">
        {quiz.description || 'No description provided.'}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-ink-50 px-3 py-2.5 text-xs">
        <div>
          <dt className="font-semibold uppercase tracking-wide text-ink-400">Subject</dt>
          <dd className="mt-0.5 font-medium text-ink-800">{quiz.subjectName || quiz.subject}</dd>
        </div>
        <div>
          <dt className="font-semibold uppercase tracking-wide text-ink-400">Teacher</dt>
          <dd className="mt-0.5 font-medium text-ink-800">{quiz.teacherName || '—'}</dd>
        </div>
        <div>
          <dt className="font-semibold uppercase tracking-wide text-ink-400">Semester</dt>
          <dd className="mt-0.5 font-medium text-ink-800">{quiz.semester || '—'}</dd>
        </div>
        <div>
          <dt className="font-semibold uppercase tracking-wide text-ink-400">Section</dt>
          <dd className="mt-0.5 font-medium text-ink-800">{quiz.section || '—'}</dd>
        </div>
      </dl>

      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
        <p className="flex items-center gap-1.5 text-[11px] text-ink-400">
          <CalendarDays className="h-3 w-3" />
          Starts {formatDateTime(quiz.startTime)}
        </p>
        <Button size="sm" iconRight={ArrowRight} onClick={() => navigate(`/student/quizzes/${quiz.id}`)}>
          Start quiz
        </Button>
      </div>
    </div>
  );
}
