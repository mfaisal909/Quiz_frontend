import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flag,
  ListChecks,
  Loader2,
  Maximize,
  Send,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import { attemptApi, resultApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useCountdown } from '../../hooks/useCountdown.js';
import { useAntiCheat } from '../../hooks/useAntiCheat.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ProgressBar from '../../components/ui/ProgressBar.jsx';
import { FullPageLoader } from '../../components/ui/Spinner.jsx';
import { cn, formatTimer } from '../../utils/format.js';

const letters = 'ABCDEF';

export default function Exam() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState('');
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [saveState, setSaveState] = useState('saved');
  const [savedAt, setSavedAt] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [monitoring, setMonitoring] = useState(false);

  const submittedRef = useRef(false);
  const submittingRef = useRef(false);
  const pendingSavesRef = useRef(0);
  const saveQueueRef = useRef(Promise.resolve());
  const submitNowRef = useRef(null);
  const stopMonitoringRef = useRef(null);

  const goToResult = useCallback(
    (resultId, { autoSubmitted = false, reason = '' } = {}) => {
      submittedRef.current = true;
      setMonitoring(false);
      stopMonitoringRef.current?.();
      const message = autoSubmitted
        ? reason === 'time'
          ? 'Time expired. Your assessment was submitted automatically.'
          : 'The violation limit was reached. Your assessment was submitted automatically.'
        : 'Assessment submitted successfully.';
      if (autoSubmitted) {
        toast.warning(message, { title: 'Auto-submitted' });
      } else {
        toast.success(message, { title: 'Submission received' });
      }
      navigate(`/student/results/${resultId}`, {
        replace: true,
        state: { autoSubmitted, reason }
      });
    },
    [navigate, toast]
  );

  const handleViolationAutoSubmit = useCallback(
    (payload) => {
      if (payload?.resultId) {
        goToResult(payload.resultId, { autoSubmitted: true, reason: 'violation' });
        return;
      }
      submitNowRef.current?.({ autoSubmitted: true, reason: 'violation' });
    },
    [goToResult]
  );

  const antiCheat = useAntiCheat({
    enabled: Boolean(attempt) && monitoring && !submitting,
    attemptId,
    initialViolations: attempt?.violationsCount || 0,
    initialMaxViolations: attempt?.maxViolations || 0,
    onAutoSubmit: handleViolationAutoSubmit,
    onViolationFailure: (message) => toast.error(message, { title: 'Monitoring error' })
  });

  useEffect(() => {
    stopMonitoringRef.current = antiCheat.stopMonitoring;

    if (antiCheat.isFullscreen === false && !submitting) {
      antiCheat.requestFullscreen().catch(() => {
        // Browser blocked auto-fullscreen; user will click button manually
      });
    }
  }, [antiCheat.isFullscreen, submitting, attempt?.id]);

  const resolveResult = useCallback(
    async (resultId) => {
      if (resultId) {
        goToResult(resultId, { autoSubmitted: true, reason: 'time' });
        return;
      }
      try {
        const response = await resultApi.byAttempt(attemptId);
        goToResult(response.data.data.result.id, { autoSubmitted: true, reason: 'time' });
      } catch {
        toast.error('This attempt is already closed, but its result could not be loaded.');
        navigate('/student/results', { replace: true });
      }
    },
    [attemptId, goToResult, navigate, toast]
  );

  useEffect(() => {
    let cancelled = false;

    async function loadAttempt() {
      setLoading(true);
      try {
        const response = await attemptApi.get(attemptId);
        if (cancelled) return;
        const data = response.data.data.attempt;
        const answerMap = {};
        data.answers.forEach((answer) => {
          answerMap[answer.questionId] = answer.selectedOptionIndex;
        });
        setAttempt(data);
        setAnswers(answerMap);
        setCurrentIndex(
          Math.min(Math.max(0, data.currentQuestionIndex || 0), Math.max(0, data.questions.length - 1))
        );
        setMonitoring(true);
      } catch (error) {
        if (cancelled) return;
        const status = error?.response?.status;
        const payload = error?.response?.data?.data;
        if (status === 409) {
          await resolveResult(payload?.resultId);
          return;
        }
        setFatalError(getErrorMessage(error, 'Unable to load this attempt.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAttempt();
    return () => {
      cancelled = true;
    };
  }, [attemptId, resolveResult]);

  const submitNow = useCallback(
    async ({ autoSubmitted = false, reason = 'manual' } = {}) => {
      if (submittingRef.current || submittedRef.current) return;
      submittingRef.current = true;
      submittedRef.current = true;
      setSubmitting(true);
      setMonitoring(false);
      stopMonitoringRef.current?.();

      if (document.fullscreenElement) {
        await document.exitFullscreen?.().catch(() => {});
      }

      try {
        await saveQueueRef.current;
        const response = await attemptApi.submit(attemptId, { autoSubmitted });
        const result = response.data.data.result;
        goToResult(result.id, { autoSubmitted, reason });
      } catch (error) {
        submittedRef.current = false;
        submittingRef.current = false;
        setSubmitting(false);
        setMonitoring(true);
        toast.error(getErrorMessage(error, 'Unable to submit your assessment.'));
      }
    },
    [attemptId, goToResult, toast]
  );

  useEffect(() => {
    submitNowRef.current = submitNow;
  }, [submitNow]);

  const remainingSeconds = useCountdown(attempt?.endsAt, () => {
    if (!submittedRef.current) {
      submitNowRef.current?.({ autoSubmitted: true, reason: 'time' });
    }
  });

  useEffect(() => {
    if (!attempt || submittedRef.current) return undefined;
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [attempt]);

  const questions = attempt?.questions || [];
  const question = questions[currentIndex];
  const answeredCount = useMemo(
    () =>
      questions.filter((item) => answers[item.id] !== null && answers[item.id] !== undefined).length,
    [questions, answers]
  );
  const unansweredCount = questions.length - answeredCount;
  const currentAnswer = question ? answers[question.id] : null;
  const progress = questions.length ? (answeredCount / questions.length) * 100 : 0;
  const urgent = remainingSeconds <= 60;

  const persistAnswer = useCallback(
    (questionId, selectedOptionIndex, questionIndex) => {
      pendingSavesRef.current += 1;
      setSaveState('saving');

      const task = saveQueueRef.current.then(() =>
        attemptApi.saveAnswer(attemptId, {
          questionId,
          selectedOptionIndex,
          currentQuestionIndex: questionIndex
        })
      );
      saveQueueRef.current = task.catch(() => {});

      task
        .then(() => {
          pendingSavesRef.current = Math.max(0, pendingSavesRef.current - 1);
          if (pendingSavesRef.current === 0) {
            setSaveState('saved');
            setSavedAt(new Date());
          }
        })
        .catch((error) => {
          pendingSavesRef.current = Math.max(0, pendingSavesRef.current - 1);
          setSaveState('error');
          const status = error?.response?.status;
          const payload = error?.response?.data?.data;
          if (status === 409) {
            resolveResult(payload?.resultId);
            return;
          }
          toast.error(getErrorMessage(error, 'Your answer could not be saved.'), {
            title: 'Save failed'
          });
        });
    },
    [attemptId, resolveResult, toast]
  );

  const selectOption = (optionIndex) => {
    if (!question || submitting) return;
    if (answers[question.id] === optionIndex) return;
    setAnswers((current) => ({ ...current, [question.id]: optionIndex }));
    persistAnswer(question.id, optionIndex, currentIndex);
  };

  const goToQuestion = (index) => {
    if (index < 0 || index >= questions.length) return;
    setCurrentIndex(index);
  };

  const handleManualSubmit = async () => {
    setConfirmOpen(false);
    await submitNow({ autoSubmitted: false, reason: 'manual' });
  };

  if (loading) return <FullPageLoader label="Opening your secure exam…" />;

  if (fatalError || !attempt) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-lg font-bold text-ink-900">Unable to open exam</h1>
          <p className="mt-2 text-sm text-ink-500">{fatalError || 'This attempt could not be found.'}</p>
          <Button className="mt-5" variant="outline" onClick={() => navigate('/student/quizzes')}>
            Back to quizzes
          </Button>
        </div>
      </div>
    );
  }

  const meta = attempt.quizMeta || {};

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="sticky top-0 z-30 border-b border-ink-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-950 font-display text-[11px] font-extrabold text-white">
              SQ
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-ink-900">{meta.title}</p>
              <p className="text-[11px] text-ink-400">
                {meta.subject} · {questions.length} questions · {attempt.totalMarks} marks
              </p>
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div
              className={cn(
                'flex items-center gap-2 rounded-lg border px-3 py-2',
                urgent
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-ink-200 bg-ink-50 text-ink-700'
              )}
            >
              <Clock3 className="h-4 w-4" />
              <div className="leading-none">
                <p className="text-[9px] font-semibold uppercase tracking-wider opacity-70">Time left</p>
                <p className={cn('mt-0.5 font-mono text-base font-bold', urgent && 'animate-pulse')}>
                  {formatTimer(remainingSeconds)}
                </p>
              </div>
            </div>

            <div
              className={cn(
                'flex items-center gap-2 rounded-lg border px-3 py-2',
                antiCheat.violations > 0
                  ? 'border-amber-200 bg-amber-50 text-amber-700'
                  : 'border-ink-200 bg-ink-50 text-ink-600'
              )}
            >
              <ShieldAlert className="h-4 w-4" />
              <div className="leading-none">
                <p className="text-[9px] font-semibold uppercase tracking-wider opacity-70">Violations</p>
                <p className="mt-0.5 text-sm font-bold">
                  {antiCheat.violations}
                  <span className="text-xs font-medium opacity-70"> / {antiCheat.maxViolations}</span>
                </p>
              </div>
            </div>

            {!antiCheat.isFullscreen ? (
              <Button
                size="sm"
                variant="outline"
                icon={Maximize}
                onClick={() => antiCheat.requestFullscreen()}
                className="hidden sm:inline-flex"
              >
                Fullscreen
              </Button>
            ) : null}

            <Button
              size="sm"
              variant="secondary"
              icon={Send}
              onClick={() => setConfirmOpen(true)}
              loading={submitting}
            >
              Submit
            </Button>
          </div>
        </div>
        <ProgressBar value={progress} tone="brand" height="h-1" className="rounded-none bg-ink-100" />
      </header>

      <div className="border-b border-ink-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 py-3 text-xs sm:grid-cols-3 sm:px-6 lg:grid-cols-6">
          {[
            ['Student', attempt.examInfo?.fullName],
            ['Roll number', attempt.examInfo?.rollNumber],
            ['Department', attempt.examInfo?.department],
            ['Subject', attempt.examInfo?.subjectName],
            ['Subject code', attempt.examInfo?.subjectCode],
            ['Exam title', attempt.examInfo?.examTitle || meta.title]
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-ink-400">{label}</p>
              <p className="mt-0.5 truncate font-semibold text-ink-800">{value || '—'}</p>
            </div>
          ))}
        </div>
      </div>

      {!antiCheat.isFullscreen && !submitting ? (
        <div className="border-b border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-2.5 sm:px-6">
            <Maximize className="h-4 w-4 shrink-0 text-amber-600" />
            <p className="min-w-0 flex-1 text-xs text-amber-800">
              Secure fullscreen mode is not active. Return to fullscreen to reduce violation risk.
            </p>
            <Button size="sm" variant="outline" icon={Maximize} onClick={() => antiCheat.requestFullscreen()}>
              Enter fullscreen
            </Button>
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="rounded-2xl border border-ink-200/80 bg-white shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <Badge tone="info">Question {currentIndex + 1}</Badge>
                <span className="text-xs text-ink-400">of {questions.length}</span>
                {currentAnswer !== null && currentAnswer !== undefined ? (
                  <Badge tone="success" dot>
                    Answered
                  </Badge>
                ) : (
                  <Badge tone="neutral" dot>
                    Unanswered
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-ink-400">
                <span>
                  <span className="font-semibold text-emerald-600">{answeredCount}</span> answered
                </span>
                <span>
                  <span className="font-semibold text-ink-600">{unansweredCount}</span> remaining
                </span>
              </div>
            </div>

            <div className="exam-no-select px-5 py-6 sm:px-7">
              {question ? (
                <>
                  <p className="font-display text-lg font-bold leading-relaxed text-ink-900 sm:text-xl">
                    {question.text}
                  </p>
                  <div className="mt-6 space-y-2.5">
                    {question.options.map((option, position) => {
                      const selected = currentAnswer === option.index;
                      return (
                        <button
                          key={option.index}
                          type="button"
                          onClick={() => selectOption(option.index)}
                          className={cn(
                            'flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition',
                            selected
                              ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/20'
                              : 'border-ink-200 bg-white hover:border-brand-200 hover:bg-brand-50/30'
                          )}
                        >
                          <span
                            className={cn(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold',
                              selected
                                ? 'border-brand-600 bg-brand-600 text-white'
                                : 'border-ink-200 bg-ink-50 text-ink-500'
                            )}
                          >
                            {selected ? <Check className="h-4 w-4" /> : letters[position]}
                          </span>
                          <span
                            className={cn(
                              'text-sm leading-relaxed',
                              selected ? 'font-semibold text-brand-900' : 'text-ink-700'
                            )}
                          >
                            {option.text}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="text-sm text-ink-500">No questions are available in this attempt.</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 px-5 py-4">
              <div className="flex items-center gap-2 text-xs text-ink-400">
                {saveState === 'saving' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-500" />
                    Saving answer…
                  </>
                ) : saveState === 'error' ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
                    Save failed — your selection is kept locally.
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    Answers auto-saved
                    {savedAt ? ` at ${savedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  icon={ChevronLeft}
                  disabled={currentIndex === 0}
                  onClick={() => goToQuestion(currentIndex - 1)}
                >
                  Previous
                </Button>
                {currentIndex === questions.length - 1 ? (
                  <Button size="sm" icon={Flag} onClick={() => setConfirmOpen(true)}>
                    Review & submit
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    iconRight={ChevronRight}
                    onClick={() => goToQuestion(currentIndex + 1)}
                  >
                    Next
                  </Button>
                )}
              </div>
            </div>
          </section>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-ink-900">Question navigator</h2>
                <span className="text-[10px] font-semibold text-ink-400">
                  {answeredCount}/{questions.length}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-6 gap-1.5">
                {questions.map((item, index) => {
                  const answered = answers[item.id] !== null && answers[item.id] !== undefined;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => goToQuestion(index)}
                      className={cn(
                        'flex h-8 items-center justify-center rounded-md text-xs font-bold transition',
                        index === currentIndex
                          ? 'bg-brand-600 text-white ring-2 ring-brand-300'
                          : answered
                            ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                            : 'bg-ink-100 text-ink-500 hover:bg-ink-200'
                      )}
                      aria-label={`Go to question ${index + 1}${answered ? ', answered' : ', unanswered'}`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-ink-400">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-sm bg-brand-600" /> Current
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-sm bg-emerald-400" /> Answered
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-sm bg-ink-200" /> Unanswered
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <h2 className="font-display text-sm font-bold text-ink-900">Integrity status</h2>
              </div>
              <div className="mt-3 space-y-2.5 text-xs text-ink-500">
                <div className="flex items-center justify-between gap-2">
                  <span>Fullscreen</span>
                  <Badge tone={antiCheat.isFullscreen ? 'success' : 'warning'} dot>
                    {antiCheat.isFullscreen ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Violations</span>
                  <span className="font-semibold text-ink-800">
                    {antiCheat.violations} of {antiCheat.maxViolations}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Tab monitoring</span>
                  <Badge tone="success" dot>
                    Listening
                  </Badge>
                </div>
              </div>
              <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-[10px] leading-relaxed text-ink-500">
                Switching tabs, losing focus, or leaving fullscreen is recorded and may trigger
                automatic submission.
              </p>
            </div>

            <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
              <div className="flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-brand-600" />
                <h2 className="font-display text-sm font-bold text-ink-900">Submission</h2>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-500">
                {unansweredCount > 0
                  ? `${unansweredCount} question${unansweredCount === 1 ? '' : 's'} still unanswered.`
                  : 'All questions have been answered.'}
              </p>
              <Button className="mt-3 w-full" variant="secondary" size="sm" icon={Send} onClick={() => setConfirmOpen(true)}>
                Submit assessment
              </Button>
            </div>
          </aside>
        </div>
      </main>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Submit your assessment?"
        description="Once submitted, this attempt cannot be reopened."
        icon={Send}
        iconTone="brand"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={submitting}>
              Keep working
            </Button>
            <Button variant="secondary" icon={Send} loading={submitting} onClick={handleManualSubmit}>
              Submit now
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-ink-50 p-3">
            <p className="text-lg font-bold text-ink-900">{questions.length}</p>
            <p className="text-[11px] text-ink-500">Total</p>
          </div>
          <div className="rounded-lg bg-emerald-50 p-3">
            <p className="text-lg font-bold text-emerald-700">{answeredCount}</p>
            <p className="text-[11px] text-emerald-600">Answered</p>
          </div>
          <div className="rounded-lg bg-amber-50 p-3">
            <p className="text-lg font-bold text-amber-700">{unansweredCount}</p>
            <p className="text-[11px] text-amber-600">Unanswered</p>
          </div>
        </div>
        {unansweredCount > 0 ? (
          <p className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            Unanswered questions receive no marks. You can return to the exam and complete them before
            submitting.
          </p>
        ) : (
          <p className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs leading-relaxed text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            All questions are answered. Your final score will be calculated by the server immediately
            after submission.
          </p>
        )}
      </Modal>

      <Modal
        open={Boolean(antiCheat.warning)}
        onClose={antiCheat.dismissWarning}
        dismissible={!antiCheat.warning?.auto}
        title={
          antiCheat.warning?.auto
            ? 'Assessment auto-submitted'
            : 'Exam integrity warning'
        }
        description={
          antiCheat.warning?.auto
            ? 'The examination has been closed by the monitoring system.'
            : antiCheat.warning?.message || 'A suspicious activity has been recorded for this attempt.'
        }
        icon={ShieldAlert}
        iconTone="rose"
        footer={
          antiCheat.warning?.auto ? (
            <Button
              variant="secondary"
              onClick={() => {
                if (antiCheat.warning?.resultId) {
                  goToResult(antiCheat.warning.resultId, {
                    autoSubmitted: true,
                    reason: 'violation'
                  });
                } else {
                  submitNow({ autoSubmitted: true, reason: 'violation' });
                }
              }}
              loading={submitting}
            >
              View result
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                icon={Maximize}
                onClick={() => antiCheat.requestFullscreen()}
              >
                Return to fullscreen
              </Button>
              <Button variant="secondary" onClick={antiCheat.dismissWarning}>
                <ArrowLeft className="h-4 w-4" />
                Back to exam
              </Button>
            </>
          )
        }
      >
        {antiCheat.warning ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="text-sm font-semibold text-rose-900">{antiCheat.warning.message}</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-700">
                  {antiCheat.warning.auto
                    ? 'This attempt is now closed and cannot be reopened.'
                    : 'This incident has been saved with a timestamp. Repeated incidents may close your exam automatically.'}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink-600">Violations recorded</span>
                <span className="font-bold text-ink-900">
                  {antiCheat.warning.count ?? antiCheat.violations} /{' '}
                  {antiCheat.warning.max ?? antiCheat.maxViolations}
                </span>
              </div>
              <ProgressBar
                value={
                  (antiCheat.warning.max ?? antiCheat.maxViolations) > 0
                    ? ((antiCheat.warning.count ?? antiCheat.violations) /
                        (antiCheat.warning.max ?? antiCheat.maxViolations)) *
                      100
                    : 100
                }
                tone="rose"
                className="mt-2"
              />
              {!antiCheat.warning.auto ? (
                <p className="mt-2 text-[11px] text-ink-400">
                  Remaining before automatic submission:{' '}
                  <span className="font-semibold text-ink-700">
                    {antiCheat.warning.remaining ??
                      Math.max(
                        0,
                        (antiCheat.warning.max ?? antiCheat.maxViolations) -
                          (antiCheat.warning.count ?? antiCheat.violations)
                      )}
                  </span>
                </p>
              ) : null}
            </div>

            <p className="flex items-start gap-2 rounded-lg bg-ink-50 px-3 py-2.5 text-[11px] leading-relaxed text-ink-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
              Browser monitoring discourages tab switching and leaving the exam screen. It cannot
              fully lock your device or block operating-system shortcuts.
            </p>
          </div>
        ) : null}
      </Modal>

      {submitting ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink-950/60 backdrop-blur-sm">
          <div className="rounded-2xl bg-white px-8 py-6 text-center shadow-soft">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-600" />
            <p className="mt-3 font-display text-sm font-bold text-ink-900">Submitting your assessment…</p>
            <p className="mt-1 text-xs text-ink-500">Calculating your final score securely on the server.</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
