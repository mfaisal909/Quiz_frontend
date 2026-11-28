import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  HelpCircle,
  ListChecks,
  ShieldAlert,
  Target,
  Trophy,
  XCircle
} from 'lucide-react';
import { resultApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import { cn, formatDateTime, formatTimeTaken } from '../../utils/format.js';

const letters = 'ABCDEF';

export default function ResultDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isTeacher } = useAuth();
  
  const resultsPath = isTeacher ? '/teacher/results' : '/student/results';
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await resultApi.get(id);
      setResult(response.data.data.result);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to load this result.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <SectionLoader label={isTeacher ? 'Loading result…' : 'Loading your result…'} />;

  if (!result) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-card">
        <p className="text-sm text-rose-700">{error}</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate(resultsPath)}>
          Back to results
        </Button>
      </div>
    );
  }

  const tone = result.passed ? 'success' : 'danger';
  const ringColor = result.passed ? '#10b981' : '#f43f5e';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={resultsPath}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 transition hover:text-brand-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to results
        </Link>
        <p className="text-xs text-ink-400">Submitted {formatDateTime(result.submittedAt)}</p>
      </div>

      {location.state?.autoSubmitted ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            This attempt was submitted automatically
            {location.state.reason === 'time' ? ' when the timer expired' : ' after the violation limit was reached'}.
            Your answers up to that point were graded.
          </span>
        </div>
      ) : null}

      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink-950 via-brand-950 to-brand-800 p-6 text-white shadow-soft sm:p-8">
        <div className="absolute inset-0 grid-pattern opacity-40" />
        <div className="relative flex flex-wrap items-center justify-between gap-8">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={tone} dot className="bg-white/10 text-white ring-white/20">
                {result.passed ? 'Passed' : 'Not passed'}
              </Badge>
              <Badge tone="info" className="bg-white/10 text-brand-100 ring-white/15">
                {result.quiz?.subject}
              </Badge>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {result.quiz?.title}
            </h1>
            {isTeacher && result.student ? (
              <p className="mt-2 text-sm text-ink-300">
                Student: <span className="font-semibold text-white">{result.student.name}</span>
                {result.student.studentId ? ` · ${result.student.studentId}` : ''} · {result.student.email}
              </p>
            ) : null}
            <p className="mt-2 text-sm text-ink-300">
              Final score <span className="font-semibold text-white">{result.score}</span> out of{' '}
              <span className="font-semibold text-white">{result.totalMarks}</span> · passing marks{' '}
              {result.quiz?.passingMarks ?? result.totalMarks * 0.5}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Correct', value: result.correctCount },
                { label: 'Incorrect', value: result.wrongCount },
                { label: 'Unanswered', value: result.unansweredCount },
                { label: 'Violations', value: result.violationCount }
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-ink-400">{item.label}</p>
                  <p className="mt-0.5 font-display text-lg font-bold">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div
            className="relative flex h-40 w-40 shrink-0 items-center justify-center rounded-full"
            style={{
              background: `conic-gradient(${ringColor} 0% ${Math.min(100, result.percentage)}%, rgba(255,255,255,0.12) ${Math.min(100, result.percentage)}% 100%)`
            }}
          >
            <div className="flex h-[124px] w-[124px] flex-col items-center justify-center rounded-full bg-ink-950 text-center">
              <p className="font-display text-3xl font-extrabold">{result.percentage}%</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-wider text-ink-400">Final score</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Target, label: 'Marks earned', value: `${result.score} / ${result.totalMarks}` },
          { icon: Clock3, label: 'Time taken', value: formatTimeTaken(result.timeTakenSeconds) },
          { icon: ListChecks, label: 'Questions', value: result.correctCount + result.wrongCount + result.unansweredCount },
          { icon: ShieldAlert, label: 'Violations recorded', value: result.violationCount }
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
            <div className="flex items-center gap-2 text-ink-400">
              <item.icon className="h-4 w-4" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">{item.label}</span>
            </div>
            <p className="mt-1.5 text-sm font-bold text-ink-900">{item.value}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Detailed breakdown"
          description="Review each question, your answer, and the correct answer."
          action={
            result.breakdown?.length ? (
              <Badge tone={tone}>{result.passed ? 'Passed assessment' : 'Below passing marks'}</Badge>
            ) : null
          }
        />
        {result.breakdown?.length ? (
          <div className="divide-y divide-ink-100">
            {result.breakdown.map((item, index) => {
              const answered = item.selectedOptionIndex !== null && item.selectedOptionIndex !== undefined;
              const status = item.isCorrect ? 'correct' : answered ? 'wrong' : 'unanswered';
              const StatusIcon = item.isCorrect ? CheckCircle2 : answered ? XCircle : HelpCircle;
              return (
                <div key={`${item.questionId}-${index}`} className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                        status === 'correct'
                          ? 'bg-emerald-50 text-emerald-600'
                          : status === 'wrong'
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-ink-100 text-ink-400'
                      )}
                    >
                      <StatusIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                          Question {index + 1}
                        </p>
                        <Badge
                          tone={status === 'correct' ? 'success' : status === 'wrong' ? 'danger' : 'neutral'}
                        >
                          {status === 'correct' ? 'Correct' : status === 'wrong' ? 'Incorrect' : 'Unanswered'}
                        </Badge>
                        <span className="text-[11px] text-ink-400">
                          {item.marksAwarded > 0 ? '+' : ''}
                          {item.marksAwarded} marks
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold leading-relaxed text-ink-900">
                        {item.questionText}
                      </p>
                      <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                        {item.options.map((option, optionIndex) => {
                          const isCorrect = optionIndex === item.correctOptionIndex;
                          const isSelected = optionIndex === item.selectedOptionIndex;
                          return (
                            <div
                              key={`${item.questionId}-option-${optionIndex}`}
                              className={cn(
                                'flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs',
                                isCorrect
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : isSelected
                                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                                    : 'border-ink-100 bg-ink-50/60 text-ink-600'
                              )}
                            >
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[10px] font-bold">
                                {letters[optionIndex]}
                              </span>
                              <span className="flex-1">{option}</span>
                              {isCorrect ? (
                                <span className="shrink-0 text-[10px] font-bold uppercase">Correct</span>
                              ) : isSelected ? (
                                <span className="shrink-0 text-[10px] font-bold uppercase">Your answer</span>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                      {item.explanation ? (
                        <p className="mt-2.5 rounded-lg bg-brand-50/60 px-3 py-2 text-xs leading-relaxed text-brand-900">
                          <span className="font-semibold">Explanation: </span>
                          {item.explanation}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={HelpCircle}
            title="Answer review is not available"
            description="The detailed answer breakdown could not be loaded for this result. Your score has still been calculated and saved."
            className="py-10"
          />
        )}
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => navigate(resultsPath)}>
          All results
        </Button>
        {result.quiz?.id ? (
          <Button
            variant="secondary"
            onClick={() =>
              navigate(
                isTeacher
                  ? `/teacher/quizzes/${result.quiz.id}/statistics`
                  : `/student/quizzes/${result.quiz.id}`
              )
            }
          >
            <Trophy className="h-4 w-4" />
            {isTeacher ? 'Quiz statistics' : 'View assessment'}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
