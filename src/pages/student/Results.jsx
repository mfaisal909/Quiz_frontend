import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  Search,
  Target,
  TrendingUp
} from 'lucide-react';
import { resultApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Input, Select } from '../../components/ui/Input.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import { formatDateTime, formatTimeTaken, scoreTone } from '../../utils/format.js';

export default function StudentResults() {
  const toast = useToast();
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await resultApi.my();
      setResults(response.data.data.results || []);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load your results.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const average = results.length
      ? results.reduce((sum, result) => sum + result.percentage, 0) / results.length
      : 0;
    const best = results.reduce((max, result) => Math.max(max, result.percentage), 0);
    const passed = results.filter((result) => result.passed).length;
    return {
      average: average.toFixed(1),
      best,
      passed,
      passRate: results.length ? Math.round((passed / results.length) * 100) : 0
    };
  }, [results]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return results.filter((result) => {
      const matchesSearch =
        !term ||
        result.quiz?.title?.toLowerCase().includes(term) ||
        result.quiz?.subject?.toLowerCase().includes(term);
      const matchesFilter =
        filter === 'all' ||
        (filter === 'passed' && result.passed) ||
        (filter === 'failed' && !result.passed);
      return matchesSearch && matchesFilter;
    });
  }, [results, search, filter]);

  if (loading) return <SectionLoader label="Loading your results…" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Performance"
        title="My results"
        subtitle="Review every submitted assessment, including scores, percentages, and pass status."
        actions={
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Average score" value={`${stats.average}%`} icon={TrendingUp} accent="brand" />
        <StatCard label="Best score" value={`${stats.best}%`} icon={Award} accent="amber" />
        <StatCard label="Passed" value={stats.passed} icon={CheckCircle2} accent="emerald" />
        <StatCard label="Pass rate" value={`${stats.passRate}%`} icon={Target} accent="violet" />
      </div>

      <div className="rounded-2xl border border-ink-200/80 bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-[minmax(0,300px)_150px]">
            <Input
              icon={Search}
              placeholder="Search quiz or subject…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search results"
            />
            <Select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter results">
              <option value="all">All results</option>
              <option value="passed">Passed</option>
              <option value="failed">Not passed</option>
            </Select>
          </div>
          <p className="text-xs text-ink-400">
            {filtered.length} result{filtered.length === 1 ? '' : 's'}
          </p>
        </div>

        {error ? (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
        ) : null}

        {filtered.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={results.length === 0 ? 'No results yet' : 'No matching results'}
            description={
              results.length === 0
                ? 'Your results will appear here after you submit an assessment.'
                : 'Try clearing the search or choosing a different filter.'
            }
            action={
              results.length === 0 ? (
                <Button variant="outline" size="sm" onClick={() => navigate('/student/quizzes')}>
                  Browse quizzes
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setFilter('all');
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <div className="table-scroll">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50/60 text-[11px] uppercase tracking-wider text-ink-400">
                  <th className="px-5 py-3 font-semibold">Assessment</th>
                  <th className="px-5 py-3 font-semibold">Score</th>
                  <th className="px-5 py-3 font-semibold">Percentage</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Violations</th>
                  <th className="px-5 py-3 font-semibold">Submitted</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {filtered.map((result) => {
                  const tone = scoreTone(result.percentage);
                  return (
                    <tr key={result.id} className="transition hover:bg-ink-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink-900">{result.quiz?.title || 'Quiz'}</p>
                        <p className="mt-0.5 text-xs text-ink-400">{result.quiz?.subject}</p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ink-800">
                        {result.score} / {result.totalMarks}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-md px-2 py-1 text-xs font-bold ${
                            tone === 'success'
                              ? 'bg-emerald-50 text-emerald-700'
                              : tone === 'warning'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {result.percentage}%
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tone={result.passed ? 'success' : 'danger'} dot>
                          {result.passed ? 'Passed' : 'Not passed'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-ink-600">{result.violationCount}</td>
                      <td className="px-5 py-3.5 text-xs text-ink-500">
                        {formatDateTime(result.submittedAt)}
                        <span className="ml-1 text-ink-400">· {formatTimeTaken(result.timeTakenSeconds)}</span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/student/results/${result.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                        >
                          View <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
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

