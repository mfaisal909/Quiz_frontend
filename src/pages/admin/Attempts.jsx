import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ClipboardList,
  Clock3,
  Eye,
  RefreshCw,
  ShieldAlert,
  Timer,
  UsersRound
} from 'lucide-react';
import { attemptApi, quizApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Select } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import { formatDateTime } from '../../utils/format.js';

const statusTone = {
  'in-progress': 'warning',
  submitted: 'success',
  'auto-submitted': 'info'
};

const violationLabels = {
  'tab-switch': 'Tab switch',
  'window-blur': 'Window blur',
  'fullscreen-exit': 'Fullscreen exit',
  'fullscreen-request-denied': 'Fullscreen denied',
  'copy-attempt': 'Copy attempt',
  'paste-attempt': 'Paste attempt',
  other: 'Other'
};

export default function AdminAttempts() {
  const navigate = useNavigate();
  const toast = useToast();
  const [attempts, setAttempts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 25 });
  const [quizzes, setQuizzes] = useState([]);
  const [quizFilter, setQuizFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [violationTarget, setViolationTarget] = useState(null);
  const [violations, setViolations] = useState([]);
  const [loadingViolations, setLoadingViolations] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await attemptApi.all({
        page,
        limit: 25,
        ...(quizFilter ? { quiz: quizFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {})
      });
      setAttempts(response.data.data.attempts || []);
      setPagination(response.data.data.pagination);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load quiz attempts.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [page, quizFilter, statusFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    let active = true;
    quizApi
      .list({ limit: 100, page: 1 })
      .then((response) => {
        if (active) setQuizzes(response.data.data.quizzes || []);
      })
      .catch(() => {
        if (active) setQuizzes([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const pageStats = useMemo(
    () => ({
      inProgress: attempts.filter((attempt) => attempt.status === 'in-progress').length,
      completed: attempts.filter((attempt) => attempt.status !== 'in-progress').length,
      violations: attempts.reduce((sum, attempt) => sum + attempt.violationsCount, 0)
    }),
    [attempts]
  );

  const changeQuiz = (value) => {
    setQuizFilter(value);
    setPage(1);
  };

  const changeStatus = (value) => {
    setStatusFilter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setQuizFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const openViolations = async (attempt) => {
    setViolationTarget(attempt);
    setViolations([]);
    setLoadingViolations(true);
    try {
      const response = await attemptApi.violations(attempt.id);
      setViolations(response.data.data.violations || []);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to load violation records.'));
    } finally {
      setLoadingViolations(false);
    }
  };

  const showAttempt = (attempt) => {
    if (attempt.result?.id) {
      navigate(`/teacher/results/${attempt.result.id}`);
    } else {
      openViolations(attempt);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Live monitoring"
        title="Quiz attempts"
        subtitle="Track in-progress sessions, review completed attempts, and inspect integrity violations."
        actions={
          <>
            <Button variant="outline" size="sm" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Button variant="outline" size="sm" icon={ClipboardList} onClick={() => navigate('/teacher/results')}>
              Results
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <UsersRound className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total attempts</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-ink-900">{pagination.total}</p>
        </div>
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <Activity className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">In progress here</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-amber-600">{pageStats.inProgress}</p>
        </div>
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <Clock3 className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Completed here</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-emerald-600">{pageStats.completed}</p>
        </div>
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <ShieldAlert className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Violations here</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-rose-600">{pageStats.violations}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-ink-200/80 bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 lg:flex-row lg:items-end">
          <Select
            label="Quiz"
            value={quizFilter}
            onChange={(event) => changeQuiz(event.target.value)}
            wrapperClassName="lg:max-w-sm"
          >
            <option value="">All quizzes</option>
            {quizzes.map((quiz) => (
              <option key={quiz.id} value={quiz.id}>
                {quiz.title}
              </option>
            ))}
          </Select>
          <Select
            label="Status"
            value={statusFilter}
            onChange={(event) => changeStatus(event.target.value)}
            wrapperClassName="lg:max-w-[200px]"
          >
            <option value="">All statuses</option>
            <option value="in-progress">In progress</option>
            <option value="submitted">Submitted</option>
            <option value="auto-submitted">Auto-submitted</option>
          </Select>
          {quizFilter || statusFilter ? (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
          <p className="text-xs text-ink-400 lg:ml-auto lg:pb-2">
            Page {pagination.page} of {pagination.pages}
          </p>
        </div>

        {error ? (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
        ) : null}

        {loading ? (
          <SectionLoader label="Loading attempts…" />
        ) : attempts.length === 0 ? (
          <EmptyState
            icon={Timer}
            title="No attempts found"
            description={
              quizFilter || statusFilter
                ? 'No attempts match the selected filters.'
                : 'Attempts will appear here when students start quizzes.'
            }
            action={
              quizFilter || statusFilter ? (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : null
            }
          />
        ) : (
          <>
            <div className="table-scroll">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-100 bg-ink-50/60 text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="px-5 py-3 font-semibold">Student</th>
                    <th className="px-5 py-3 font-semibold">Quiz</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Violations</th>
                    <th className="px-5 py-3 font-semibold">Started</th>
                    <th className="px-5 py-3 font-semibold">Ends / submitted</th>
                    <th className="px-5 py-3 font-semibold">Outcome</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {attempts.map((attempt) => (
                    <tr key={attempt.id} className="transition hover:bg-ink-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink-900">{attempt.student?.name || 'Student'}</p>
                        <p className="mt-0.5 text-xs text-ink-400">
                          {attempt.student?.studentId || attempt.student?.email}
                        </p>
                      </td>
                      <td className="max-w-[220px] px-5 py-3.5">
                        <p className="truncate font-medium text-ink-800">{attempt.quiz?.title}</p>
                        <p className="mt-0.5 text-xs text-ink-400">{attempt.quiz?.subject}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tone={statusTone[attempt.status] || 'neutral'} dot>
                          {attempt.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => openViolations(attempt)}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
                            attempt.violationsCount > 0
                              ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                              : 'text-ink-500 hover:bg-ink-100'
                          }`}
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          {attempt.violationsCount}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-500">{formatDateTime(attempt.startedAt)}</td>
                      <td className="px-5 py-3.5 text-xs text-ink-500">
                        {formatDateTime(attempt.submittedAt || attempt.endsAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        {attempt.result ? (
                          <div>
                            <p
                              className={`font-semibold ${
                                attempt.result.passed ? 'text-emerald-700' : 'text-rose-600'
                              }`}
                            >
                              {attempt.result.score}/{attempt.result.totalMarks} · {attempt.result.percentage}%
                            </p>
                            <p className="mt-0.5 text-[11px] text-ink-400">
                              {attempt.result.passed ? 'Passed' : 'Not passed'}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-ink-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openViolations(attempt)}
                            className="rounded-md p-1.5 text-ink-400 transition hover:bg-amber-50 hover:text-amber-600"
                            title="View violations"
                          >
                            <ShieldAlert className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => showAttempt(attempt)}
                            className="rounded-md p-1.5 text-ink-400 transition hover:bg-brand-50 hover:text-brand-600"
                            title={attempt.result ? 'View result' : 'View attempt details'}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {attempt.result ? (
                            <button
                              type="button"
                              onClick={() => navigate(`/teacher/results/${attempt.result.id}`)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                            >
                              Result <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
          </>
        )}
      </div>

      <Modal
        open={Boolean(violationTarget)}
        onClose={() => setViolationTarget(null)}
        title="Integrity violations"
        description={
          violationTarget
            ? `${violationTarget.student?.name || 'Student'} · ${violationTarget.quiz?.title || 'Quiz'}`
            : ''
        }
        icon={ShieldAlert}
        iconTone="amber"
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setViolationTarget(null)}>
            Close
          </Button>
        }
      >
        {loadingViolations ? (
          <SectionLoader label="Loading violations…" />
        ) : violations.length === 0 ? (
          <div className="py-8 text-center">
            <ShieldAlert className="mx-auto h-8 w-8 text-ink-300" />
            <p className="mt-2 text-sm text-ink-500">No violations were recorded for this attempt.</p>
          </div>
        ) : (
          <ol className="space-y-2.5">
            {violations.map((violation, index) => (
              <li
                key={violation._id || `${violation.type}-${index}`}
                className="flex items-start gap-3 rounded-lg border border-ink-100 bg-ink-50/50 p-3"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-700">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink-900">
                      {violationLabels[violation.type] || violation.type}
                    </p>
                    <p className="text-[11px] text-ink-400">{formatDateTime(violation.timestamp)}</p>
                  </div>
                  {violation.details ? (
                    <p className="mt-0.5 text-xs text-ink-500">{violation.details}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Modal>
    </div>
  );
}
