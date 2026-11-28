import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trophy,
  UsersRound
} from 'lucide-react';
import { teacherApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Select } from '../../components/ui/Input.jsx';
import ProgressBar from '../../components/ui/ProgressBar.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import Spinner, { SectionLoader } from '../../components/ui/Spinner.jsx';
import BarChart from '../../components/charts/BarChart.jsx';
import DonutChart from '../../components/charts/DonutChart.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import { cn, formatDate, formatDateTime, timeAgo } from '../../utils/format.js';

const violationLabels = {
  'tab-switch': 'Tab switch',
  'window-blur': 'Window blur',
  'fullscreen-exit': 'Fullscreen exit',
  'fullscreen-request-denied': 'Fullscreen denied',
  'copy-attempt': 'Copy attempt',
  'paste-attempt': 'Paste attempt',
  other: 'Other'
};

export default function AdminDashboard() {
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [topStudents, setTopStudents] = useState([]);
  const [topStudentsLoading, setTopStudentsLoading] = useState(false);
  const [topStudentsError, setTopStudentsError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await teacherApi.dashboard();
      setData(response.data.data);
      setSubjects(response.data.data.subjects || []);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load the dashboard.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const loadTopStudents = useCallback(async () => {
    setTopStudentsLoading(true);
    setTopStudentsError('');
    try {
      const response = await teacherApi.topStudents(
        selectedSubject ? { subject: selectedSubject } : undefined
      );
      setTopStudents(response.data.data.topStudents || []);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load top students.');
      setTopStudentsError(message);
      setTopStudents([]);
    } finally {
      setTopStudentsLoading(false);
    }
  }, [selectedSubject, toast]);

  useEffect(() => {
    loadTopStudents();
  }, [loadTopStudents]);

  useEffect(() => {
    load();
  }, [load]);

  const trendData = useMemo(
    () =>
      (data?.attemptTrend || []).map((item) => ({
        label: item.date,
        value: item.attempts
      })),
    [data]
  );

  const performanceData = useMemo(
    () =>
      (data?.quizPerformance || []).slice(0, 6).map((item) => ({
        label: item.title,
        value: item.averagePercentage,
        display: `${item.averagePercentage}% · ${item.attempts} attempts`,
        tone: item.averagePercentage >= 70 ? 'emerald' : item.averagePercentage >= 50 ? 'amber' : 'rose'
      })),
    [data]
  );

  if (loading) return <SectionLoader label="Loading institution overview…" />;

  if (!data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-card">
        <p className="text-sm text-rose-700">{error}</p>
        <Button className="mt-4" variant="outline" onClick={load}>
          Retry
        </Button>
      </div>
    );
  }

  const { stats, recentResults, quizPerformance, violationSummary } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teacher"
        title="Institution overview"
        subtitle="Monitor student performance, quiz activity, and examination integrity from one place."
        actions={
          <>
            <Button variant="outline" size="sm" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Button size="sm" icon={Plus} onClick={() => navigate('/teacher/quizzes/new')}>
              Create quiz
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 via-white to-white px-5 py-4 shadow-card">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
            <BookOpenCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-600">
              Subject management
            </p>
            <p className="font-display text-sm font-bold text-ink-900">
              {data.teacher?.subjectName || 'No subject configured'}
              {data.teacher?.subjectCode ? ` · ${data.teacher.subjectCode}` : ''}
            </p>
            <p className="text-[11px] text-ink-400">
              {data.teacher?.department || 'Department not set'} · {stats.totalSubjects} subject
              {stats.totalSubjects === 1 ? '' : 's'}
            </p>
          </div>
        </div>
        <Link
          to="/teacher/subject"
          className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-3 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
        >
          Manage subject <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total students"
          value={stats.totalStudents}
          hint="Registered student accounts"
          icon={UsersRound}
          accent="brand"
        />
        <StatCard
          label="Quizzes"
          value={stats.totalQuizzes}
          hint={`${stats.publishedQuizzes} published · ${stats.activeQuizzes} live`}
          icon={BookOpenCheck}
          accent="violet"
        />
        <StatCard
          label="Total attempts"
          value={stats.totalAttempts}
          hint={`${stats.activeAttempts} currently active`}
          icon={ClipboardList}
          accent="amber"
        />
        <StatCard
          label="Average score"
          value={`${stats.averagePercentage}%`}
          hint={`Pass rate ${stats.passRate}% across ${stats.totalResults} results`}
          icon={Trophy}
          accent="emerald"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Results published" value={stats.totalResults} icon={CheckCircle2} accent="brand" />
        <StatCard label="Passed results" value={stats.passCount} icon={CheckCircle2} accent="emerald" />
        <StatCard label="Violations recorded" value={stats.totalViolations} icon={ShieldAlert} accent="rose" />
        <StatCard
          label="Live assessments"
          value={stats.activeQuizzes}
          hint="Currently open for attempts"
          icon={Activity}
          accent="amber"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Attempt activity"
            description="Quiz attempts created over the last 7 days."
            action={<Badge tone="info" dot>Last 7 days</Badge>}
          />
          <CardBody>
            <LineChart
              data={trendData}
              formatLabel={(value) => formatDate(value).replace(/,.*/, '')}
              valueSuffix=" attempts"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Pass / fail distribution" description="Across all published results." />
          <CardBody>
            <DonutChart
              segments={[
                { label: 'Passed', value: stats.passCount, color: '#10b981' },
                { label: 'Not passed', value: Math.max(0, stats.totalResults - stats.passCount), color: '#f43f5e' }
              ]}
              centerValue={`${stats.passRate}%`}
              centerLabel="Pass rate"
            />
            <div className="mt-5 rounded-lg bg-ink-50 px-3 py-2.5 text-xs text-ink-500">
              <div className="flex items-center justify-between">
                <span>Average performance</span>
                <span className="font-bold text-ink-800">{stats.averagePercentage}%</span>
              </div>
              <ProgressBar
                value={stats.averagePercentage}
                tone={stats.averagePercentage >= 70 ? 'emerald' : stats.averagePercentage >= 50 ? 'amber' : 'rose'}
                className="mt-2"
              />
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Quiz performance"
            description="Average percentage by assessment."
            action={
              <Link to="/teacher/quizzes" className="text-xs font-semibold text-brand-600">
                Manage quizzes
              </Link>
            }
          />
          <CardBody>
            <BarChart data={performanceData} emptyLabel="Publish a quiz and collect attempts to see performance." />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Top students"
            description="Subject-wise average performance."
            action={
              <div className="flex items-center gap-2">
                <Select
                  label="Subject"
                  value={selectedSubject}
                  onChange={(event) => setSelectedSubject(event.target.value)}
                  wrapperClassName="w-[220px]"
                >
                  <option value="">All subjects</option>
                  {subjects.map((subject) => (
                    <option key={subject.subjectCode} value={subject.subjectCode}>
                      {subject.subjectName} ({subject.subjectCode})
                    </option>
                  ))}
                </Select>
                {topStudentsLoading && (
                  <span className="flex h-3 w-3 shrink-0">
                    <Spinner label="" />
                  </span>
                )}
              </div>
            }
          />
          {topStudentsError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-5 text-center">
              <p className="text-sm text-rose-700">{topStudentsError}</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={loadTopStudents}
              >
                Retry
              </Button>
            </div>
          ) : topStudentsLoading ? (
            <div className="h-64 flex items-center justify-center">
              <SectionLoader label="Loading top students…" />
            </div>
          ) : subjects.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No subjects configured"
              description="Create a published quiz to add a subject and view top students."
              className="py-10"
            />
          ) : topStudents.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No student results yet"
              description={
                selectedSubject
                  ? `No attempts found for the selected subject.`
                  : 'Top performers appear after quiz submissions.'
              }
              className="py-10"
            />
          ) : (
            <div className="divide-y divide-ink-100">
              {topStudents.map((student, index) => (
                <div key={student.studentId} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                    #{index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink-800">{student.name}</p>
                    <p className="truncate text-[11px] text-ink-400">
                      {student.department || student.email}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-600">
                      {student.averagePercentage}%
                    </p>
                    <p className="text-[10px] text-ink-400">{student.attempts} attempts</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Recent quiz attempts"
            description="Latest submissions across all assessments."
            action={
              <Link to="/teacher/attempts" className="text-xs font-semibold text-brand-600">
                View all
              </Link>
            }
          />
          {recentResults.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No attempts yet"
              description="Student submissions will appear here."
              className="py-10"
            />
          ) : (
            <div className="table-scroll">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-100 bg-ink-50/60 text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="px-5 py-2.5 font-semibold">Student</th>
                    <th className="px-5 py-2.5 font-semibold">Quiz</th>
                    <th className="px-5 py-2.5 font-semibold">Score</th>
                    <th className="px-5 py-2.5 font-semibold">Status</th>
                    <th className="px-5 py-2.5 font-semibold">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {recentResults.map((result) => (
                    <tr key={result.id} className="transition hover:bg-ink-50/60">
                      <td className="px-5 py-3">
                        <p className="font-medium text-ink-800">{result.student?.name || 'Student'}</p>
                        <p className="text-[11px] text-ink-400">{result.student?.studentId || result.student?.email}</p>
                      </td>
                      <td className="max-w-[180px] truncate px-5 py-3 text-ink-600">{result.quiz?.title}</td>
                      <td className="px-5 py-3">
                        <span className="font-semibold text-ink-800">{result.percentage}%</span>
                        <span className="ml-1 text-[11px] text-ink-400">
                          {result.score}/{result.totalMarks}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone={result.passed ? 'success' : 'danger'}>
                          {result.passed ? 'Pass' : 'Fail'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-[11px] text-ink-400">{timeAgo(result.submittedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Integrity signals" description="Recorded violation types." />
          <CardBody className="space-y-3">
            {violationSummary.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-400">No violations recorded.</p>
            ) : (
              violationSummary.map((item) => (
                <div key={item.type} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-ink-600">{violationLabels[item.type] || item.type}</span>
                  <Badge tone={item.count > 0 ? 'warning' : 'neutral'}>{item.count}</Badge>
                </div>
              ))
            )}
            <Link
              to="/teacher/attempts"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Review attempts <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardBody>
        </Card>
      </div>

      {quizPerformance?.length ? (
        <Card>
          <CardHeader
            title="Recently created quizzes"
            description="Jump into quiz management."
            action={
              <Link to="/teacher/quizzes" className="text-xs font-semibold text-brand-600">
                All quizzes
              </Link>
            }
          />
          <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {data.recentQuizzes.map((quiz) => (
              <button
                key={quiz.id}
                type="button"
                onClick={() => navigate(`/teacher/quizzes/${quiz.id}/questions`)}
                className="rounded-xl border border-ink-200 p-4 text-left transition hover:border-brand-300 hover:bg-brand-50/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={quiz.isPublished ? 'success' : 'neutral'} dot>
                    {quiz.isPublished ? 'Published' : 'Draft'}
                  </Badge>
                  <span className="text-[11px] text-ink-400">{quiz.questionsCount} questions</span>
                </div>
                <p className="mt-2 truncate text-sm font-semibold text-ink-900">{quiz.title}</p>
                <p className="text-[11px] text-ink-400">
                  {quiz.subject} A� created {formatDateTime(quiz.createdAt)}
                </p>
              </button>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
