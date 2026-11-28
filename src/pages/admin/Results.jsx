import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Award, BarChart3, Download, RefreshCw, Search, Target, UsersRound } from 'lucide-react';
import { quizApi, resultApi, attemptApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Input, Select } from '../../components/ui/Input.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import { formatDateTime, scoreTone } from '../../utils/format.js';

export default function AdminResults() {
  const navigate = useNavigate();
  const toast = useToast();
  const [results, setResults] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 25 });
  const [quizzes, setQuizzes] = useState([]);
  const [quizFilter, setQuizFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [universityFilter, setUniversityFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [passFilter, setPassFilter] = useState('');
  const [sortFilter, setSortFilter] = useState('date_desc');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [resettingAttempt, setResettingAttempt] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await resultApi.all({
        page,
        limit: 25,
        ...(quizFilter ? { quiz: quizFilter } : {}),
        ...(subjectFilter ? { subject: subjectFilter } : {}),
        ...(universityFilter ? { university: universityFilter } : {}),
        ...(departmentFilter ? { department: departmentFilter } : {}),
        ...(semesterFilter ? { semester: semesterFilter } : {}),
        ...(sectionFilter ? { section: sectionFilter } : {}),
        ...(passFilter ? { passed: passFilter } : {}),
        ...(search ? { search } : {}),
        sort: sortFilter
      });
      setResults(response.data.data.results || []);
      setPagination(response.data.data.pagination);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load assessment results.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [page, quizFilter, subjectFilter, universityFilter, departmentFilter, semesterFilter, sectionFilter, passFilter, search, sortFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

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

  const pageStats = useMemo(() => {
    if (!results.length) return { average: 0, passRate: 0, violations: 0 };
    const average = results.reduce((sum, result) => sum + result.percentage, 0) / results.length;
    const passed = results.filter((result) => result.passed).length;
    const violations = results.reduce((sum, result) => sum + result.violationCount, 0);
    return {
      average: Math.round(average * 100) / 100,
      passRate: Math.round((passed / results.length) * 100),
      violations
    };
  }, [results]);

  const subjectOptions = useMemo(() => {
    const options = new Map();
    quizzes.forEach((quiz) => {
      const name = quiz.subjectName || quiz.subject;
      const code = quiz.subjectCode;
      const value = code || name;
      if (value) options.set(value, { value, label: code ? `${name} (${code})` : name });
    });
    return Array.from(options.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [quizzes]);

  const changeQuiz = (value) => {
    setQuizFilter(value);
    setPage(1);
  };

  const changeSubject = (value) => {
    setSubjectFilter(value);
    setPage(1);
  };

  const changePass = (value) => {
    setPassFilter(value);
    setPage(1);
  };

  const changeSort = (value) => {
    setSortFilter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setQuizFilter('');
    setSubjectFilter('');
    setUniversityFilter('');
    setDepartmentFilter('');
    setSemesterFilter('');
    setSectionFilter('');
    setPassFilter('');
    setSortFilter('date_desc');
    setSearchInput('');
    setSearch('');
    setPage(1);
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const response = await resultApi.export({
        ...(quizFilter ? { quiz: quizFilter } : {}),
        ...(subjectFilter ? { subject: subjectFilter } : {}),
        ...(universityFilter ? { university: universityFilter } : {}),
        ...(departmentFilter ? { department: departmentFilter } : {}),
        ...(semesterFilter ? { semester: semesterFilter } : {}),
        ...(sectionFilter ? { section: sectionFilter } : {}),
        ...(passFilter ? { passed: passFilter } : {}),
        ...(search ? { search } : {}),
        sort: sortFilter
      });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `quiz-results-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success('Results exported to CSV.');
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to export results.'));
      } finally {
        setExporting(false);
      }
    };

    const resetAttempt = async (result) => {
      const attemptId = result.attempt;
      if (!attemptId) {
        toast.error('No attempt record found for this result.');
        return;
      }
      const confirmed = window.confirm(
        `Are you sure you want to reset this student's attempt? The student will be allowed to attempt this quiz again.\n\nStudent: ${result.studentName}\nRoll: ${result.rollNumber}\nQuiz: ${result.examTitle || result.quiz?.title}`
      );
      if (!confirmed) return;

      setResettingAttempt(attemptId);
      try {
        await attemptApi.reset(attemptId);
        toast.success('Attempt reset successfully. The student can attempt again.', { title: 'Reset successful' });
        await load();
      } catch (requestError) {
        toast.error(getErrorMessage(requestError, 'Unable to reset attempt.'));
      } finally {
        setResettingAttempt(null);
      }
    };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assessment records"
        title="All results"
        subtitle="Review every graded submission, inspect answer breakdowns, and monitor outcomes."
        actions={
          <>
            <Button variant="primary" size="sm" icon={Download} onClick={exportCsv} disabled={exporting}>
              {exporting ? 'Exporting…' : 'Export CSV'}
            </Button>
            <Button variant="outline" size="sm" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Button variant="outline" size="sm" icon={BarChart3} onClick={() => navigate('/teacher/quizzes')}>
              Quiz analytics
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <Award className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total results</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-ink-900">{pagination.total}</p>
        </div>
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <Target className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Page average</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-brand-600">{pageStats.average}%</p>
        </div>
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <UsersRound className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Page pass rate</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-emerald-600">{pageStats.passRate}%</p>
        </div>
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <BarChart3 className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Page violations</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-amber-600">{pageStats.violations}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-ink-200/80 bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 lg:flex-row lg:flex-wrap lg:items-end">
          <Input
            label="Search results"
            icon={Search}
            placeholder="Name, roll number, subject, or exam"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            wrapperClassName="lg:max-w-sm"
          />
          <Select
            label="Quiz"
            value={quizFilter}
            onChange={(event) => changeQuiz(event.target.value)}
            wrapperClassName="lg:max-w-[240px]"
          >
            <option value="">All quizzes</option>
            {quizzes.map((quiz) => (
              <option key={quiz.id} value={quiz.id}>
                {quiz.title}
              </option>
            ))}
          </Select>
          <Select
            label="Subject"
            value={subjectFilter}
            onChange={(event) => changeSubject(event.target.value)}
            wrapperClassName="lg:max-w-[220px]"
          >
            <option value="">All subjects</option>
            {subjectOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Input
            label="University"
            value={universityFilter}
            onChange={(event) => { setUniversityFilter(event.target.value); setPage(1); }}
            placeholder="University"
            wrapperClassName="lg:max-w-[180px]"
          />
          <Input
            label="Department"
            value={departmentFilter}
            onChange={(event) => { setDepartmentFilter(event.target.value); setPage(1); }}
            placeholder="Department"
            wrapperClassName="lg:max-w-[180px]"
          />
          <Input
            label="Semester"
            value={semesterFilter}
            onChange={(event) => { setSemesterFilter(event.target.value); setPage(1); }}
            placeholder="Semester"
            wrapperClassName="lg:max-w-[140px]"
          />
          <Input
            label="Section"
            value={sectionFilter}
            onChange={(event) => { setSectionFilter(event.target.value); setPage(1); }}
            placeholder="Section"
            wrapperClassName="lg:max-w-[140px]"
          />
          <Select
            label="Outcome"
            value={passFilter}
            onChange={(event) => changePass(event.target.value)}
            wrapperClassName="lg:max-w-[180px]"
          >
            <option value="">All outcomes</option>
            <option value="true">Passed only</option>
            <option value="false">Not passed only</option>
          </Select>
          <Select
            label="Sort by"
            value={sortFilter}
            onChange={(event) => changeSort(event.target.value)}
            wrapperClassName="lg:max-w-[210px]"
          >
            <option value="date_desc">Newest first</option>
            <option value="date_asc">Oldest first</option>
            <option value="marks_desc">Marks high to low</option>
            <option value="marks_asc">Marks low to high</option>
            <option value="percentage_desc">Percentage high to low</option>
            <option value="percentage_asc">Percentage low to high</option>
            <option value="name_asc">Student name A-Z</option>
            <option value="name_desc">Student name Z-A</option>
          </Select>
          {quizFilter || subjectFilter || passFilter || sortFilter !== 'date_desc' || searchInput ? (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="lg:mb-0.5">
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
          <SectionLoader label="Loading results…" />
        ) : results.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No results found"
              description={
                quizFilter || subjectFilter || passFilter || search
                  ? 'No submissions match the selected filters.'
                  : 'Results will appear here as students complete assessments.'
              }
              action={
                quizFilter || subjectFilter || passFilter || search ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : null
              }
          />
        ) : (
          <>
            <div className="table-scroll">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-100 bg-ink-50/60 text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="px-5 py-3 font-semibold">Student</th>
                    <th className="px-5 py-3 font-semibold">Quiz</th>
                    <th className="px-5 py-3 font-semibold">Obtained</th>
                    <th className="px-5 py-3 font-semibold">Total</th>
                    <th className="px-5 py-3 font-semibold">Questions</th>
                    <th className="px-5 py-3 font-semibold">Result</th>
                    <th className="px-5 py-3 font-semibold">Correct</th>
                    <th className="px-5 py-3 font-semibold">Incorrect</th>
                    <th className="px-5 py-3 font-semibold">Unanswered</th>
                    <th className="px-5 py-3 font-semibold">Violations</th>
                    <th className="px-5 py-3 font-semibold">Submitted</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {results.map((result) => {
                    const tone = scoreTone(result.percentage);
                    return (
                      <tr key={result.id} className="transition hover:bg-ink-50/60">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-ink-900">
                            {result.studentName || result.student?.name || 'Student'}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-400">
                            Roll: {result.rollNumber || result.student?.rollNumber || result.student?.studentId || '—'}
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-400">
                            {result.department || result.student?.department || 'Department not set'}
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-400">
                            {result.student?.email}
                          </p>
                        </td>
                        <td className="max-w-[220px] px-5 py-3.5">
                          <p className="truncate font-medium text-ink-800">
                            {result.examTitle || result.quiz?.title}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-400">
                            {result.subjectName || result.quiz?.subjectName || result.quiz?.subject}
                            {result.subjectCode || result.quiz?.subjectCode
                              ? ` · ${result.subjectCode || result.quiz?.subjectCode}`
                              : ''}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-ink-800">{result.score}</td>
                        <td className="px-5 py-3.5 text-ink-600">{result.totalMarks}</td>
                        <td className="px-5 py-3.5 text-ink-600">{result.totalQuestions}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex flex-col items-start gap-1">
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
                            <Badge tone={result.passed ? 'success' : 'danger'} dot>
                              {result.passed ? 'Passed' : 'Failed'}
                            </Badge>
                          </div>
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
                          {result.attempt ? (
                            <button
                              type="button"
                              onClick={() => resetAttempt(result)}
                              disabled={resettingAttempt === result.attempt}
                              className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-ink-600 hover:text-brand-600"
                            >
                              {resettingAttempt === result.attempt ? 'Resetting…' : 'Reset'}
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
