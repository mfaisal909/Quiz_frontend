import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ClipboardList,
  Clock3,
  PlayCircle,
  RefreshCw,
  ShieldAlert
} from 'lucide-react';
import { attemptApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Select } from '../../components/ui/Input.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import { attemptStatusMeta, formatDateTime } from '../../utils/format.js';

export default function StudentAttempts() {
  const toast = useToast();
  const navigate = useNavigate();
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await attemptApi.my();
      setAttempts(response.data.data.attempts || []);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load attempt history.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () => attempts.filter((attempt) => filter === 'all' || attempt.status === filter),
    [attempts, filter]
  );

  const counts = useMemo(
    () => ({
      total: attempts.length,
      active: attempts.filter((attempt) => attempt.status === 'in-progress').length,
      submitted: attempts.filter((attempt) => attempt.status === 'submitted').length,
      auto: attempts.filter((attempt) => attempt.status === 'auto-submitted').length
    }),
    [attempts]
  );

  if (loading) return <SectionLoader label="Loading attempt history…" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Exam activity"
        title="Attempt history"
        subtitle="Every quiz attempt, including active sessions, submitted assessments, and auto-submitted exams."
        actions={
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total attempts" value={counts.total} icon={ClipboardList} accent="brand" />
        <StatCard label="Active now" value={counts.active} icon={Activity} accent="amber" />
        <StatCard label="Submitted" value={counts.submitted} icon={PlayCircle} accent="emerald" />
        <StatCard label="Auto-submitted" value={counts.auto} icon={ShieldAlert} accent="rose" />
      </div>

      <div className="rounded-2xl border border-ink-200/80 bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 p-4">
          <p className="text-sm font-semibold text-ink-800">All attempts</p>
          <Select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            wrapperClassName="w-full sm:w-48"
            aria-label="Filter attempts"
          >
            <option value="all">All statuses</option>
            <option value="in-progress">In progress</option>
            <option value="submitted">Submitted</option>
            <option value="auto-submitted">Auto-submitted</option>
          </Select>
        </div>

        {error ? (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
        ) : null}

        {filtered.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={attempts.length === 0 ? 'No attempts yet' : 'No matching attempts'}
            description={
              attempts.length === 0
                ? 'Start an assessment to see your attempt activity here.'
                : 'Try selecting a different status filter.'
            }
            action={
              attempts.length === 0 ? (
                <Button variant="outline" size="sm" onClick={() => navigate('/student/quizzes')}>
                  Browse quizzes
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setFilter('all')}>
                  Clear filter
                </Button>
              )
            }
          />
        ) : (
          <div className="table-scroll">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50/60 text-[11px] uppercase tracking-wider text-ink-400">
                  <th className="px-5 py-3 font-semibold">Assessment</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Started</th>
                  <th className="px-5 py-3 font-semibold">Time / Deadline</th>
                  <th className="px-5 py-3 font-semibold">Violations</th>
                  <th className="px-5 py-3 font-semibold">Result</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {filtered.map((attempt) => {
                  const status = attemptStatusMeta[attempt.status] || attemptStatusMeta.submitted;
                  const isActive = attempt.status === 'in-progress';
                  return (
                    <tr key={attempt.id} className="transition hover:bg-ink-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink-900">{attempt.quiz?.title || 'Quiz'}</p>
                        <p className="mt-0.5 text-xs text-ink-400">{attempt.quiz?.subject}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tone={status.tone} dot>
                          {status.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-500">
                        {formatDateTime(attempt.startedAt)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-500">
                        {isActive ? (
                          <span className="flex items-center gap-1.5 font-medium text-amber-700">
                            <Clock3 className="h-3.5 w-3.5" />
                            Ends {formatDateTime(attempt.endsAt)}
                          </span>
                        ) : attempt.result ? (
                          formatDateTime(attempt.result.submittedAt)
                        ) : (
                          formatDateTime(attempt.submittedAt)
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={
                            attempt.violationsCount > 0
                              ? 'font-semibold text-amber-700'
                              : 'text-ink-500'
                          }
                        >
                          {attempt.violationsCount}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        {attempt.result ? (
                          <span className="text-xs font-semibold text-ink-800">
                            {attempt.result.score}/{attempt.result.totalMarks} · {attempt.result.percentage}%
                          </span>
                        ) : isActive ? (
                          <span className="text-xs text-ink-400">In progress</span>
                        ) : (
                          <span className="text-xs text-ink-400">Unavailable</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {isActive ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={PlayCircle}
                            onClick={() => navigate(`/student/exam/${attempt.id}`)}
                          >
                            Resume
                          </Button>
                        ) : attempt.result ? (
                          <Link
                            to={`/student/results/${attempt.result.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                          >
                            View result <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <span className="text-xs text-ink-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
