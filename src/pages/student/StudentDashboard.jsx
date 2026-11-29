import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  RefreshCw,
  TrendingUp,
  Trophy
} from 'lucide-react';
import { quizApi, resultApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../../components/ui/Card.jsx';
import { Input, Select } from '../../components/ui/Input.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import StudentQuizSearchResult from '../../components/StudentQuizSearchResult.jsx';
import ProgressBar from '../../components/ui/ProgressBar.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import BarChart from '../../components/charts/BarChart.jsx';
import { formatDateTime, formatTimeTaken, scoreTone } from '../../utils/format.js';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

let searchOptionsRequest = null;

function fetchSearchOptionsOnce() {
  if (!searchOptionsRequest) {
    searchOptionsRequest = quizApi.searchOptions().finally(() => {
      searchOptionsRequest = null;
    });
  }
  return searchOptionsRequest;
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [results, setResults] = useState([]);
  const [options, setOptions] = useState({ semesters: [], sections: [], subjects: [], teachers: [] });
  const [searchForm, setSearchForm] = useState({
    semester: '',
    section: '',
    subjectName: '',
    teacherName: '',
    rollNumber: user?.rollNumber || user?.studentId || ''
  });
  const [loading, setLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState('');
  const [optionsMeta, setOptionsMeta] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const [searchError, setSearchError] = useState('');

  const loadOptions = useCallback(async () => {
    setOptionsLoading(true);
    setOptionsError('');
    try {
      const response = await fetchSearchOptionsOnce();
      const nextOptions = response.data?.data || {};
      const semesters = asArray(nextOptions.semesters);
      const sections = asArray(nextOptions.sections);
      const subjects = asArray(nextOptions.subjects);
      const teachers = asArray(nextOptions.teachers);
      setOptions({ semesters, sections, subjects, teachers });
      setOptionsMeta(response.data?.meta || null);
      setSearchForm((current) => ({
        ...current,
        semester: current.semester || semesters[0] || '',
        section: current.section || sections[0] || '',
        subjectName: current.subjectName || subjects[0]?.subjectName || '',
        teacherName: current.teacherName || teachers[0] || ''
      }));
    } catch (requestError) {
      setOptions({ semesters: [], sections: [], subjects: [], teachers: [] });
      setOptionsMeta(null);
      setOptionsError(getErrorMessage(requestError, 'Unable to load quiz search options.'));
      toast.error(getErrorMessage(requestError, 'Unable to load quiz search options.'));
    } finally {
      setOptionsLoading(false);
    }
  }, [toast]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const resultResponse = await resultApi.my();
      setResults(asArray(resultResponse.data?.data?.results));
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load your dashboard.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const handleSearch = async (event) => {
    event.preventDefault();
    setQuizzes([]);
    setSearchError('');
    setSearched(true);
    const { semester, section, subjectName, teacherName, rollNumber } = searchForm;
    const values = {
      semester: String(semester ?? '').trim(),
      section: String(section ?? '').trim(),
      subjectName: String(subjectName ?? '').trim(),
      teacherName: String(teacherName ?? '').trim(),
      rollNumber: String(rollNumber ?? '').trim()
    };
    if (Object.values(values).some((value) => !value)) {
      setSearchError('Complete every academic field before searching.');
      return;
    }

    setSearching(true);
    try {
      const response = await quizApi.searchAcademic(values);
      setQuizzes(asArray(response.data?.data?.quizzes));
    } catch (requestError) {
      setSearchError(getErrorMessage(requestError, 'Unable to search for quizzes.'));
    } finally {
      setSearching(false);
    }
  };

  const handleClearSearch = () => {
    setQuizzes([]);
    setSearched(false);
    setSearchError('');
    setSearchForm({
      semester: options.semesters[0] || '',
      section: options.sections[0] || '',
      subjectName: options.subjects[0]?.subjectName || '',
      teacherName: options.teachers[0] || '',
      rollNumber: user?.rollNumber || user?.studentId || ''
    });
  };

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setSearchForm((current) => ({
      ...current,
      rollNumber: current.rollNumber || user?.rollNumber || user?.studentId || ''
    }));
  }, [user]);

  const stats = useMemo(() => {
    const average = results.length
      ? results.reduce((sum, result) => sum + result.percentage, 0) / results.length
      : 0;
    const best = results.reduce((max, result) => Math.max(max, result.percentage), 0);
    return {
      average: Number(average.toFixed(1)),
      best,
      passed: results.filter((result) => result.passed).length,
      available: quizzes.filter(
        (quiz) => quiz.availability === 'active' && (quiz.attemptsRemaining > 0 || quiz.inProgressAttemptId)
      ).length
    };
  }, [quizzes, results]);

  const activeAttempt = quizzes.find((quiz) => quiz.inProgressAttemptId);
  const recentResults = results.slice(0, 5);
  const trendData = results
    .slice(0, 6)
    .reverse()
    .map((result) => ({
      label: result.quiz?.title?.slice(0, 14) || 'Quiz',
      value: result.percentage,
      display: `${result.percentage}%`,
      tone: scoreTone(result.percentage) === 'success' ? 'emerald' : scoreTone(result.percentage) === 'warning' ? 'amber' : 'rose'
    }));

  if (loading) return <SectionLoader label="Preparing your dashboard…" />;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink-950 via-brand-950 to-brand-800 px-6 py-7 text-white shadow-soft sm:px-8">
        <div className="absolute inset-0 grid-pattern opacity-50" />
        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <Badge tone="success" dot className="bg-white/10 text-emerald-200 ring-white/15">
              Student workspace
            </Badge>
            <h1 className="mt-3 text-balance font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {greeting()}, {user?.name?.split(' ')[0]}.
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-300">
              {activeAttempt
                ? 'You have an assessment in progress. Resume it before the timer expires.'
                : stats.available > 0
                  ? `You have ${stats.available} assessment${stats.available === 1 ? '' : 's'} open right now.`
                  : 'You are all caught up. New assessments will appear here when published.'}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                size="sm"
                className="bg-white text-ink-900 hover:bg-ink-100 focus-visible:ring-white"
                iconRight={ArrowRight}
                onClick={() => navigate('/student/quizzes')}
              >
                Browse quizzes
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-ink-200 hover:bg-white/10 hover:text-white"
                onClick={() => navigate('/student/results')}
              >
                View results
              </Button>
            </div>
          </div>
          <div className="w-full max-w-[220px] rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-300">
              Average score
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold">{stats.average}%</p>
            <ProgressBar
              value={stats.average}
              tone={scoreTone(stats.average) === 'success' ? 'emerald' : scoreTone(stats.average) === 'warning' ? 'amber' : 'rose'}
              className="mt-2 bg-white/10"
            />
            <p className="mt-2 text-[11px] text-ink-300">
              Best performance: <span className="font-semibold text-white">{stats.best}%</span>
            </p>
          </div>
        </div>
      </section>

      <Card>
        <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Name', value: user?.name },
            { label: 'University', value: user?.university },
            { label: 'Department', value: user?.department },
            { label: 'Class', value: user?.class },
            { label: 'Section', value: user?.section },
            { label: 'Semester', value: user?.semester },
            { label: 'Subject', value: user?.subjectName },
            { label: 'Registration no.', value: user?.rollNumber || user?.studentId }
          ].map((item) => (
            <div key={item.label}>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">{item.label}</p>
              <p className="mt-0.5 text-sm font-medium text-ink-800">{item.value || '—'}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      {activeAttempt ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5">
          <CalendarClock className="h-5 w-5 shrink-0 text-amber-600" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-amber-900">
              {activeAttempt.title} is in progress
            </p>
            <p className="text-xs text-amber-700">
              Your attempt ends {formatDateTime(activeAttempt.inProgressEndsAt)}. The timer continues
              to run.
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            iconRight={ArrowRight}
            onClick={() => navigate(`/student/exam/${activeAttempt.inProgressAttemptId}`)}
          >
            Resume now
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Average score"
          value={`${stats.average}%`}
          hint={`Across ${results.length} completed attempt${results.length === 1 ? '' : 's'}`}
          icon={TrendingUp}
          accent="brand"
        />
        <StatCard
          label="Passed quizzes"
          value={stats.passed}
          hint={`${results.length - stats.passed} not passed`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Best score"
          value={`${stats.best}%`}
          hint="Your highest result so far"
          icon={Trophy}
          accent="amber"
        />
        <StatCard
          label="Open assessments"
          value={stats.available}
          hint="Available to start or resume"
          icon={BookOpenCheck}
          accent="violet"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card>
            <CardHeader
              title="Find your quiz"
              description="University, department, and class come from your account. Choose from the academic details assigned to you."
            />
            <CardBody>
              <form onSubmit={handleSearch} className="grid gap-4 sm:grid-cols-2">
                <Input label="University" value={user?.university || ''} readOnly hint="From your account" />
                <Input label="Department" value={user?.department || ''} readOnly hint="From your account" />
                <Input label="Class" value={user?.class || ''} readOnly hint="From your account" />
                <Select
                  label="Semester"
                  value={searchForm.semester}
                  onChange={(event) => setSearchForm((current) => ({ ...current, semester: event.target.value }))}
                  disabled={optionsLoading || options.semesters.length === 0}
                  required
                >
                  <option value="">{optionsLoading ? 'Loading…' : 'Select semester'}</option>
                  {options.semesters.map((semester) => (
                    <option key={semester} value={semester}>{semester}</option>
                  ))}
                </Select>
                <Select
                  label="Section"
                  value={searchForm.section}
                  onChange={(event) => setSearchForm((current) => ({ ...current, section: event.target.value }))}
                  disabled={optionsLoading || options.sections.length === 0}
                  required
                >
                  <option value="">{optionsLoading ? 'Loading…' : 'Select section'}</option>
                  {options.sections.map((section) => (
                    <option key={section} value={section}>{section}</option>
                  ))}
                </Select>
                <Select
                  label="Subject name"
                  value={searchForm.subjectName}
                  onChange={(event) => setSearchForm((current) => ({ ...current, subjectName: event.target.value }))}
                  disabled={optionsLoading || options.subjects.length === 0}
                  required
                >
                  <option value="">{optionsLoading ? 'Loading…' : 'Select subject'}</option>
                  {options.subjects.map((subject, index) => (
                    <option key={`${subject.subjectName}-${subject.subjectCode || index}`} value={subject.subjectName}>
                      {subject.subjectName}
                      {subject.subjectCode ? ` (${subject.subjectCode})` : ''}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Teacher name"
                  value={searchForm.teacherName}
                  onChange={(event) => setSearchForm((current) => ({ ...current, teacherName: event.target.value }))}
                  disabled={optionsLoading || options.teachers.length === 0}
                  required
                >
                  <option value="">{optionsLoading ? 'Loading…' : 'Select teacher'}</option>
                  {options.teachers.map((teacher) => (
                    <option key={teacher} value={teacher}>{teacher}</option>
                  ))}
                </Select>
                <Input
                  label="Roll number"
                  value={searchForm.rollNumber}
                  onChange={(event) => setSearchForm((current) => ({ ...current, rollNumber: event.target.value }))}
                  placeholder="e.g. CS-001"
                  required
                />
                <div className="flex items-end gap-2 sm:col-span-2">
                  <Button type="submit" loading={searching}>
                    Search quizzes
                  </Button>
                  {searched ? (
                    <Button type="button" variant="outline" onClick={handleClearSearch} disabled={searching}>
                      Clear search
                    </Button>
                  ) : null}
                </div>
              </form>
              {optionsError ? (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  <p>{optionsError}</p>
                  <Button type="button" variant="outline" size="sm" className="mt-2" onClick={loadOptions}>
                    Retry
                  </Button>
                </div>
              ) : null}
              {!optionsError && optionsMeta?.profileComplete === false ? (
                <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  Complete your profile before searching:{' '}
                  {asArray(optionsMeta.missingFields).join(', ')}.{' '}
                  <Link className="font-semibold underline" to="/student/profile">
                    Update profile
                  </Link>
                </div>
              ) : null}
              {!optionsError &&
              !optionsLoading &&
              optionsMeta?.profileComplete !== false &&
              !options.semesters.length &&
              !options.sections.length &&
              !options.subjects.length &&
              !options.teachers.length ? (
                <div className="mt-4 rounded-lg border border-ink-200 bg-ink-50 px-3 py-2 text-sm text-ink-600">
                  No published quizzes are assigned to your academic group yet.
                </div>
              ) : null}
              {searchError ? (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {searchError}
                </div>
              ) : null}
            </CardBody>
          </Card>

          <div className="mt-6">
            <div className="mb-3">
              <h2 className="font-display text-lg font-bold text-ink-900">Matching quizzes</h2>
              <p className="text-sm text-ink-500">Only quizzes that match every field are returned by the server.</p>
            </div>
            {!searched ? (
              <Card>
                <EmptyState
                  icon={GraduationCap}
                  title="Search to see your quizzes"
                  description="Enter your academic details above to find published quizzes assigned to you."
                />
              </Card>
            ) : searchError ? null : quizzes.length === 0 ? (
              <Card>
                <EmptyState
                  icon={GraduationCap}
                  title="No quiz found for the provided academic information."
                  description="Check your semester, section, subject, teacher, and roll number, then search again."
                />
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {quizzes.map((quiz) => (
                  <StudentQuizSearchResult key={quiz.id} quiz={quiz} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Recent results"
              description="Your latest submissions"
              action={
                <Link to="/student/results" className="text-xs font-semibold text-brand-600">
                  View all
                </Link>
              }
            />
            {recentResults.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No results yet"
                description="Complete an assessment to see your score here."
                className="py-10"
              />
            ) : (
              <div className="divide-y divide-ink-100">
                {recentResults.map((result) => {
                  const tone = scoreTone(result.percentage);
                  return (
                    <Link
                      key={result.id}
                      to={`/student/results/${result.id}`}
                      className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-ink-50/70"
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          tone === 'success'
                            ? 'bg-emerald-50 text-emerald-700'
                            : tone === 'warning'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {result.percentage}%
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-800">
                          {result.quiz?.title || 'Quiz'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-400">
                          {formatDateTime(result.submittedAt)} · {formatTimeTaken(result.timeTakenSeconds)}
                        </p>
                      </div>
                      <Badge tone={result.passed ? 'success' : 'danger'}>
                        {result.passed ? 'Pass' : 'Fail'}
                      </Badge>
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Score trend" description="Most recent assessments" />
            <CardBody>
              <BarChart data={trendData} emptyLabel="Complete a quiz to see your trend." />
            </CardBody>
          </Card>
        </div>
      </div>

      {error ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <Button size="sm" variant="outline" icon={RefreshCw} onClick={load}>
            Retry
          </Button>
        </div>
      ) : null}
    </div>
  );
}
