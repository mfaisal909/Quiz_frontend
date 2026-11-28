import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  Clock3,
  IdCard,
  ListChecks,
  PlayCircle,
  RotateCcw,
  ShieldAlert,
  Target,
  Trophy,
  UserRound
} from 'lucide-react';
import Badge from './ui/Badge.jsx';
import Button from './ui/Button.jsx';
import { availabilityMeta, formatDateTime, formatDurationMinutes } from '../utils/format.js';

export default function QuizCard({ quiz, compact = false, needsVerification = false, onVerify }) {
  const navigate = useNavigate();
  const availability = availabilityMeta[quiz.availability] || availabilityMeta.draft;
  const inProgress = Boolean(quiz.inProgressAttemptId);
  const canStart = quiz.availability === 'active' && quiz.attemptsRemaining > 0 && !needsVerification;
  const hasResult = Boolean(quiz.bestResultId);

  let primaryLabel = 'View details';
  let primaryIcon = ArrowRight;
  let primaryAction = () => navigate(`/student/quizzes/${quiz.id}`);

  if (inProgress) {
    primaryLabel = 'Resume exam';
    primaryIcon = RotateCcw;
    primaryAction = () => navigate(`/student/exam/${quiz.inProgressAttemptId}`);
  } else if (canStart) {
    primaryLabel = 'Start quiz';
    primaryIcon = PlayCircle;
    primaryAction = () => navigate(`/student/quizzes/${quiz.id}`);
  } else if (hasResult) {
    primaryLabel = 'View best result';
    primaryIcon = Trophy;
    primaryAction = () => navigate(`/student/results/${quiz.bestResultId}`);
  } else if (quiz.availability === 'upcoming') {
    primaryLabel = 'View schedule';
  }

  return (
    <div className="flex h-full flex-col rounded-2xl border border-ink-200/80 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={availability.tone} dot>
            {availability.label}
          </Badge>
          <Badge tone="info">{quiz.subject}</Badge>
          {quiz.subjectCode ? (
            <Badge tone="neutral" className="font-mono">
              {quiz.subjectCode}
            </Badge>
          ) : null}
        </div>
        {inProgress ? <Badge tone="warning">In progress</Badge> : null}
      </div>

      <h3 className="mt-3 font-display text-lg font-bold leading-snug text-ink-900">{quiz.title}</h3>
      {quiz.description ? (
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-500">{quiz.description}</p>
      ) : null}
      {quiz.teacherName ? (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-500">
          <UserRound className="h-3.5 w-3.5 text-ink-400" />
          {quiz.teacherName}
        </p>
      ) : null}

      <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs text-ink-500">
        <span className="flex items-center gap-1.5">
          <Clock3 className="h-3.5 w-3.5 text-ink-400" />
          {formatDurationMinutes(quiz.durationMinutes)}
        </span>
        <span className="flex items-center gap-1.5">
          <ListChecks className="h-3.5 w-3.5 text-ink-400" />
          {quiz.questionsCount} questions
        </span>
        <span className="flex items-center gap-1.5">
          <Target className="h-3.5 w-3.5 text-ink-400" />
          {quiz.totalMarks} marks · pass {quiz.passingMarks}
        </span>
        <span className="flex items-center gap-1.5">
          <ShieldAlert className="h-3.5 w-3.5 text-ink-400" />
          {quiz.maxViolations} violation limit
        </span>
      </div>

      {!compact ? (
        <div className="mt-4 rounded-lg bg-ink-50 px-3 py-2.5 text-xs text-ink-500">
          <div className="flex items-center justify-between gap-3">
            <span>
              Attempts used:{' '}
              <span className="font-semibold text-ink-700">
                {quiz.attemptsUsed ?? 0} / {quiz.attemptsAllowed}
              </span>
            </span>
            {hasResult ? (
              <span className="font-semibold text-emerald-600">Best {quiz.bestPercentage}%</span>
            ) : null}
          </div>
          {inProgress ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-amber-700">
              <CalendarClock className="h-3.5 w-3.5" />
              Active attempt ends {formatDateTime(quiz.inProgressEndsAt)}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <div className="space-y-0.5 text-[11px] text-ink-400">
          <p className="flex items-center gap-1">
            <CalendarDays className="h-3 w-3" />
            Starts {formatDateTime(quiz.startTime)}
          </p>
          <p className="flex items-center gap-1">
            <CalendarClock className="h-3 w-3" />
            Ends {formatDateTime(quiz.endTime)}
          </p>
        </div>
        {needsVerification ? (
          <Button
            size="sm"
            variant="outline"
            icon={IdCard}
            onClick={onVerify}
            className="border-amber-200 text-amber-700 hover:bg-amber-50 hover:text-amber-900"
          >
            Verify Roll Number
          </Button>
        ) : (
          <Button size="sm" variant={inProgress ? 'secondary' : 'primary'} iconRight={primaryIcon} onClick={primaryAction}>
            {primaryLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
