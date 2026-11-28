import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpenCheck,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileText,
  IdCard,
  ListChecks,
  Maximize,
  MonitorCheck,
  PlayCircle,
  RotateCcw,
  ShieldAlert,
  Target,
  Trophy,
  UserRound
} from 'lucide-react';
import { quizApi, registeredStudentApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import {
  availabilityMeta,
  formatDateTime,
  formatDurationMinutes
} from '../../utils/format.js';

export default function QuizInstructions() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const [rollVerifyStatus, setRollVerifyStatus] = useState(null);
  const [examInfo, setExamInfo] = useState({
    fullName: '',
    rollNumber: '',
    department: '',
    subjectName: '',
    subjectCode: '',
    examTitle: ''
  });

  const updateExamInfo = (field, value) => {
    setExamInfo((current) => ({ ...current, [field]: value }));
    if (error) setError('');
    setRollVerifyStatus(null);
  };

  const verifyRollNumber = useCallback(async () => {
    if (!quiz || !examInfo.rollNumber.trim()) return;
    setRollVerifyStatus(null);
    try {
      const response = await registeredStudentApi.verify(quiz.id, examInfo.rollNumber.trim());
      if (response.data.data.verified) {
        setRollVerifyStatus('verified');
        toast.success(response.data.message, { title: 'Roll number verified' });
      } else {
        setRollVerifyStatus('denied');
        toast.error(response.data.message, { title: 'Access denied' });
      }
    } catch {
      setRollVerifyStatus('denied');
      toast.error('Unable to verify roll number.', { title: 'Verification failed' });
    }
  }, [quiz, examInfo.rollNumber, toast]);

  useEffect(() => {
    if (!quiz) return;
    setExamInfo({
      fullName: user?.name || '',
      rollNumber: user?.rollNumber || user?.studentId || '',
      department: user?.department || '',
      subjectName: quiz.subjectName || quiz.subject || '',
      subjectCode: quiz.subjectCode || '',
      examTitle: quiz.title || ''
    });
  }, [quiz, user]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await quizApi.get(id);
      setQuiz(response.data.data.quiz);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to load this quiz.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStart = async () => {
    const details = {
      fullName: examInfo.fullName.trim(),
      rollNumber: examInfo.rollNumber.trim(),
      department: examInfo.department.trim(),
      subjectName: examInfo.subjectName.trim(),
      subjectCode: examInfo.subjectCode.trim().toUpperCase(),
      examTitle: examInfo.examTitle.trim()
    };

    if (Object.values(details).some((value) => !value)) {
      setError('Complete every field in the examination information form before starting.');
      return;
    }
    if (!/^[A-Za-z]{2,12}-\d{2,4}$/.test(details.subjectCode)) {
      setError('Subject code must look like DBMS-301.');
      return;
    }

    setStarting(true);
    setError('');
    try {
      const examInfoResponse = await quizApi.submitExamInfo(quiz.id, details);
      const examInfoId = examInfoResponse.data.data.examInformation.id;
      const response = await quizApi.start(quiz.id, { examInfoId });
      const data = response.data.data;

      if (data.submitted && data.resultId) {
        toast.info(response.data.message || 'This attempt has already been submitted.', {
          title: 'Attempt closed'
        });
        navigate(`/student/results/${data.resultId}`, { replace: true });
        return;
      }

      const attempt = data.attempt;
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        toast.warning('Your browser blocked fullscreen. Use the secure-mode banner in the exam to enable it.', {
          title: 'Fullscreen required'
        });
      }

      toast.success(data.resumed ? 'Resuming your active attempt.' : 'Your timer has started. Good luck!', {
        title: data.resumed ? 'Attempt resumed' : 'Assessment started'
      });
      navigate(`/student/exam/${attempt.id}`, { replace: true });
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to start this quiz.');
      setError(message);
      toast.error(message);
    } finally {
      setStarting(false);
    }
  };

  if (loading) return <SectionLoader label="Loading quiz details…" />;

  if (!quiz) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-card">
        <p className="text-sm text-rose-700">{error || 'Quiz not found.'}</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate('/student/quizzes')}>
          Back to quizzes
        </Button>
      </div>
    );
  }

  const availability = availabilityMeta[quiz.availability] || availabilityMeta.draft;
  const canStart = quiz.availability === 'active' && quiz.attemptsRemaining > 0;
  const inProgress = Boolean(quiz.inProgressAttemptId);
  const usedAllAttempts = quiz.attemptsRemaining <= 0 && !inProgress;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/student/quizzes"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 transition hover:text-brand-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to quizzes
        </Link>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink-950 via-brand-950 to-brand-800 p-6 text-white shadow-soft sm:p-8">
        <div className="absolute inset-0 grid-pattern opacity-40" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={availability.tone} dot className="bg-white/10 text-white ring-white/20">
              {availability.label}
            </Badge>
            <Badge tone="info" className="bg-white/10 text-brand-100 ring-white/15">
              {quiz.subject}
            </Badge>
            {quiz.subjectCode ? (
              <Badge tone="neutral" className="bg-white/10 text-white ring-white/15">
                {quiz.subjectCode}
              </Badge>
            ) : null}
            {inProgress ? (
              <Badge tone="warning" className="bg-amber-400/15 text-amber-200 ring-amber-300/20">
                Attempt in progress
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-3 text-balance font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            {quiz.title}
          </h1>
          {quiz.description ? (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-300">{quiz.description}</p>
          ) : null}
          <p className="mt-4 text-xs text-ink-400">
            Created by {quiz.createdBy?.name || 'Instructor'} · {quiz.attemptsUsed} of{' '}
            {quiz.attemptsAllowed} attempt{quiz.attemptsAllowed === 1 ? '' : 's'} used
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Clock3, label: 'Duration', value: formatDurationMinutes(quiz.durationMinutes) },
          { icon: ListChecks, label: 'Questions', value: `${quiz.questionsCount} multiple-choice` },
          { icon: Target, label: 'Marks', value: `${quiz.totalMarks} total · ${quiz.passingMarks} to pass` },
          { icon: ShieldAlert, label: 'Violation limit', value: `${quiz.maxViolations} before auto-submit` }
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

      {error ? (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      {canStart && !inProgress ? (
        <Card>
          <CardHeader
            title="Examination information form"
            description="Complete these verified details before the timer starts. They will appear on your exam and result."
            action={<Badge tone="warning">Required</Badge>}
          />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              icon={UserRound}
              value={examInfo.fullName}
              onChange={(event) => updateExamInfo('fullName', event.target.value)}
              required
            />
            <Input
              label="Roll number"
              icon={IdCard}
              value={examInfo.rollNumber}
              onChange={(event) => updateExamInfo('rollNumber', event.target.value)}
              required
              wrapperClassName="relative"
            />
            {rollVerifyStatus === 'verified' ? (
              <Badge tone="success" className="mt-1.5 text-xs">
                ✓ Roll number verified
              </Badge>
            ) : rollVerifyStatus === 'denied' ? (
              <Badge tone="danger" className="mt-1.5 text-xs">
                ✗ Access denied for this roll number
              </Badge>
            ) : null}
            <Button
              size="sm"
              variant="outline"
              onClick={verifyRollNumber}
              className="mt-1.5"
            >
              Verify roll number
            </Button>
            <Input
              label="Department"
              icon={Building2}
              value={examInfo.department}
              onChange={(event) => updateExamInfo('department', event.target.value)}
              required
            />
            <Input
              label="Subject name"
              icon={BookOpenCheck}
              value={examInfo.subjectName}
              onChange={(event) => updateExamInfo('subjectName', event.target.value)}
              required
            />
            <Input
              label="Subject code"
              icon={BookOpenCheck}
              placeholder="DBMS-301"
              value={examInfo.subjectCode}
              onChange={(event) => updateExamInfo('subjectCode', event.target.value)}
              required
            />
            <Input
              label="Exam title"
              icon={FileText}
              value={examInfo.examTitle}
              onChange={(event) => updateExamInfo('examTitle', event.target.value)}
              required
            />
          </CardBody>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Examination instructions" description="Read carefully before you begin." />
            <CardBody className="space-y-3 text-sm leading-relaxed text-ink-600">
              <p>
                This is a timed, single-answer multiple-choice assessment. The timer starts as soon as
                you launch the exam and continues even if you leave the page.
              </p>
              <ul className="space-y-2">
                {[
                  'You can move between questions using the Previous and Next buttons or the question navigator.',
                  'Answers are saved automatically to the server as you select them.',
                  'You may change an answer before submitting the final assessment.',
                  'The quiz is submitted automatically when the timer reaches zero.',
                  quiz.negativeMarking
                    ? `Negative marking is enabled: ${quiz.negativeMarkValue} mark(s) are deducted for each incorrect answer.`
                    : 'There is no negative marking for incorrect answers.',
                  quiz.showCorrectAnswers
                    ? 'Correct answers and explanations will be available after submission.'
                    : 'Correct answers will not be shown automatically after submission.'
                ].map((instruction) => (
                  <li key={instruction} className="flex gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{instruction}</span>
                  </li>
                ))}
              </ul>
              {quiz.instructions ? (
                <div className="rounded-lg border border-brand-100 bg-brand-50/60 p-3.5 text-sm text-brand-900">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                    Instructor note
                  </p>
                  <p className="mt-1 whitespace-pre-line">{quiz.instructions}</p>
                </div>
              ) : null}
              {quiz.pdfUrl ? (
                <a
                  href={quiz.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-3 rounded-lg border border-ink-200 bg-white px-3.5 py-3 text-sm font-semibold text-ink-800 transition hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <span className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-brand-600" />
                    {quiz.pdfOriginalName || 'Open quiz PDF'}
                  </span>
                  <ExternalLink className="h-4 w-4 text-ink-400" />
                </a>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Exam integrity monitoring"
              description="This assessment uses browser-based proctoring signals."
              action={<Badge tone="success" dot>Active</Badge>}
            />
            <CardBody className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { icon: Maximize, title: 'Fullscreen mode', text: 'The exam requests fullscreen when you start.' },
                  { icon: MonitorCheck, title: 'Tab & focus tracking', text: 'Tab switches and focus loss are recorded.' },
                  { icon: ShieldAlert, title: 'Violation limit', text: `${quiz.maxViolations} recorded violations trigger automatic submission.` },
                  { icon: AlertTriangle, title: 'Recorded with timestamps', text: 'Each incident is saved with the type and time.' }
                ].map((item) => (
                  <div key={item.title} className="flex gap-3 rounded-lg border border-ink-100 bg-ink-50/60 p-3">
                    <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <div>
                      <p className="text-xs font-bold text-ink-800">{item.title}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-ink-500">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="rounded-lg bg-ink-50 px-3 py-2.5 text-[11px] leading-relaxed text-ink-500">
                Browser-based monitoring can discourage tab switching and leaving the exam screen, but
                it cannot fully lock your computer or block operating-system shortcuts. Please close
                unrelated applications before starting.
              </p>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Your assessment" />
            <CardBody className="space-y-4">
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink-500">Opens</span>
                  <span className="font-medium text-ink-800">{formatDateTime(quiz.startTime)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink-500">Closes</span>
                  <span className="font-medium text-ink-800">{formatDateTime(quiz.endTime)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink-500">Attempts remaining</span>
                  <span className="font-medium text-ink-800">{quiz.attemptsRemaining}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink-500">Best score</span>
                  <span className="font-medium text-ink-800">
                    {quiz.bestPercentage !== null && quiz.bestPercentage !== undefined
                      ? `${quiz.bestPercentage}%`
                      : '—'}
                  </span>
                </div>
              </div>

              {inProgress ? (
                <Button
                  className="w-full"
                  size="lg"
                  variant="secondary"
                  iconRight={RotateCcw}
                  onClick={() => navigate(`/student/exam/${quiz.inProgressAttemptId}`)}
                >
                  Resume active attempt
                </Button>
              ) : canStart ? (
                <Button
                  className="w-full"
                  size="lg"
                  iconRight={PlayCircle}
                  loading={starting}
                  onClick={handleStart}
                >
                  {starting ? 'Starting…' : 'Start assessment'}
                </Button>
              ) : usedAllAttempts ? (
                <div className="space-y-3">
                  <p className="rounded-lg border border-ink-200 bg-ink-50 px-3 py-2.5 text-xs text-ink-600">
                    You have used all allowed attempts for this quiz.
                  </p>
                  {quiz.bestResultId ? (
                    <Button
                      className="w-full"
                      variant="outline"
                      icon={Trophy}
                      onClick={() => navigate(`/student/results/${quiz.bestResultId}`)}
                    >
                      View your best result
                    </Button>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-lg border border-ink-200 bg-ink-50 px-3 py-2.5 text-xs text-ink-600">
                  {quiz.availability === 'upcoming'
                    ? `This assessment opens ${formatDateTime(quiz.startTime)}.`
                    : 'This assessment is no longer accepting attempts.'}
                </div>
              )}

              <p className="text-center text-[11px] text-ink-400">
                Starting the exam verifies the examination information form and requests fullscreen mode.
              </p>
            </CardBody>
          </Card>

          {quiz.results?.length ? (
            <Card>
              <CardHeader title="Previous attempts" />
              <div className="divide-y divide-ink-100">
                {quiz.results.map((result) => (
                  <Link
                    key={result.id}
                    to={`/student/results/${result.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-ink-50/70"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink-800">{result.percentage}%</p>
                      <p className="text-[11px] text-ink-400">{formatDateTime(result.submittedAt)}</p>
                    </div>
                    <Badge tone={result.passed ? 'success' : 'danger'}>
                      {result.passed ? 'Pass' : 'Fail'}
                    </Badge>
                  </Link>
                ))}
              </div>
            </Card>
          ) : null}

          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="text-[11px] leading-relaxed text-amber-800">
              The countdown begins immediately. Make sure you have a stable connection and enough time
              to complete all questions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
