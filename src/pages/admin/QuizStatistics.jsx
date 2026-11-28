import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  ListChecks,
  Pencil,
  RefreshCw,
  ShieldAlert,
  Target,
  TrendingUp,
  Trophy,
  UsersRound
} from 'lucide-react';
import { quizApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import BarChart from '../../components/charts/BarChart.jsx';
import DonutChart from '../../components/charts/DonutChart.jsx';
import { formatDateTime, scoreTone } from '../../utils/format.js';

const violationLabels = {
  'tab-switch': 'Tab switch',
  'window-blur': 'Window blur',
  'fullscreen-exit': 'Fullscreen exit',
  'fullscreen-request-denied': 'Fullscreen denied',
  'copy-attempt': 'Copy attempt',
  'paste-attempt': 'Paste attempt',
  other: 'Other'
};

export default function QuizStatistics() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await quizApi.statistics(id);
      setData(response.data.data);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load quiz statistics.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const distributionData = useMemo(
    () =>
      (data?.stats.distribution || []).map((item) => ({
        label: item.range,
        value: item.count,
        tone: item.range === '80-100%' ? 'emerald' : item.range === '0-20%' ? 'rose' : 'brand'
      })),
    [data]
  );

  const violationData = useMemo(
    () =>
      (data?.stats.violationsByType || []).map((item) => ({
        label: violationLabels[item.type] || item.type,
        value: item.count,
        tone: 'amber'
      })),
    [data]
  );

  if (loading) return <SectionLoader label="Loading quiz analytics…" />;

  if (!data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-card">
        <p className="text-sm text-rose-700">{error || 'Quiz not found.'}</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate('/teacher/quizzes')}>
          Back to quizzes
        </Button>
      </div>
    );
  }

  const { quiz, stats, results } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/teacher/quizzes')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 transition hover:text-brand-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to quizzes
        </button>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" icon={ListChecks} onClick={() => navigate(`/teacher/quizzes/${id}/questions`)}>
            Questions
          </Button>
          <Button variant="outline" size="sm" icon={Pencil} onClick={() => navigate(`/teacher/quizzes/${id}/edit`)}>
            Edit settings
          </Button>
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={quiz.availability === 'active' ? 'success' : quiz.availability === 'upcoming' ? 'warning' : 'neutral'} dot>
            {quiz.availability}
          </Badge>
          <Badge tone="info">{quiz.subject}</Badge>
          <Badge tone={quiz.isPublished ? 'success' : 'neutral'}>
            {quiz.isPublished ? 'Published' : 'Draft'}
          </Badge>
        </div>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
          {quiz.title}
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          Quiz statistics · {quiz.questionsCount} questions · {quiz.totalMarks} marks ·{' '}
          {formatDateTime(quiz.startTime)} to {formatDateTime(quiz.endTime)}
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Submissions"
          value={stats.submissions}
          hint={`${stats.startedCount ?? 0}/${stats.maxParticipants ?? 50} started`}
          icon={ClipboardList}
          accent="brand"
        />
        <StatCard
          label="Average score"
          value={`${stats.averagePercentage}%`}
          hint={`Highest ${stats.highestPercentage}% · lowest ${stats.lowestPercentage}%`}
          icon={TrendingUp}
          accent="violet"
        />
        <StatCard
          label="Pass rate"
          value={`${stats.passRate}%`}
          hint={`${stats.passCount} passed · ${stats.failCount} not passed`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Violations"
          value={stats.totalViolations}
          hint={`${stats.uniqueStudents} unique students assessed`}
          icon={ShieldAlert}
          accent="rose"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader title="Pass / fail" description="Submission outcomes." />
          <CardBody>
            <DonutChart
              segments={[
                { label: 'Passed', value: stats.passCount, color: '#10b981' },
                { label: 'Not passed', value: stats.failCount, color: '#f43f5e' }
              ]}
              centerValue={`${stats.passRate}%`}
              centerLabel="Pass rate"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Score distribution" description="Number of students per score band." />
          <CardBody>
            <BarChart data={distributionData} emptyLabel="No submissions yet." />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Violation types" description="Recorded integrity signals." />
          <CardBody>
            {violationData.length ? (
              <BarChart data={violationData} />
            ) : (
              <div className="flex h-44 flex-col items-center justify-center text-center">
                <ShieldAlert className="h-8 w-8 text-ink-300" />
                <p className="mt-2 text-sm text-ink-400">No violations recorded.</p>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Student results"
          description={`${results.length} submission${results.length === 1 ? '' : 's'} for this quiz.`}
          action={<Badge tone="info">{stats.uniqueStudents} students</Badge>}
        />
        {results.length === 0 ? (
          <EmptyState
            icon={UsersRound}
            title="No submissions yet"
            description="Student results will appear here after they complete the quiz."
            className="py-12"
          />
        ) : (
          <div className="table-scroll">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50/60 text-[11px] uppercase tracking-wider text-ink-400">
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Score</th>
                  <th className="px-5 py-3 font-semibold">Percentage</th>
                  <th className="px-5 py-3 font-semibold">Correct</th>
                  <th className="px-5 py-3 font-semibold">Incorrect</th>
                  <th className="px-5 py-3 font-semibold">Unanswered</th>
                  <th className="px-5 py-3 font-semibold">Violations</th>
                  <th className="px-5 py-3 font-semibold">Submitted</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {results.map((result) => {
                  const tone = scoreTone(result.percentage);
                  return (
                    <tr key={result.id} className="transition hover:bg-ink-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink-900">{result.student?.name || 'Student'}</p>
                        <p className="mt-0.5 text-xs text-ink-400">
                          {result.student?.studentId || result.student?.email}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ink-800">
                        {result.score}/{result.totalMarks}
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
                      <td className="px-5 py-3.5 text-emerald-700">{result.correctCount}</td>
                      <td className="px-5 py-3.5 text-rose-600">{result.wrongCount}</td>
                      <td className="px-5 py-3.5 text-ink-500">{result.unansweredCount}</td>
                      <td className="px-5 py-3.5">
                        <span className={result.violationCount > 0 ? 'font-semibold text-amber-700' : 'text-ink-500'}>
                          {result.violationCount}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-500">{formatDateTime(result.submittedAt)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(`/teacher/results/${result.id}`)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                        >
                          View <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" icon={Target} onClick={() => navigate('/teacher/results')}>
          All results
        </Button>
        <Button variant="secondary" icon={Trophy} onClick={() => navigate(`/teacher/quizzes/${id}/questions`)}>
          Manage questions
        </Button>
      </div>
    </div>
  );
}
