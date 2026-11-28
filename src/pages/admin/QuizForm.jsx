import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  FileText,
  ListChecks,
  Save,
  Settings2,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { quizApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../../components/ui/Card.jsx';
import { Checkbox, Input, Textarea } from '../../components/ui/Input.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import {
  formatDateTime,
  formatDurationMinutes,
  toDateTimeLocal,
  toIsoString
} from '../../utils/format.js';

function defaultForm() {
  const start = new Date(Date.now());
  const end = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  return {
    title: '',
    description: '',
    subject: '',
    subjectName: '',
    subjectCode: '',
    university: '',
    department: '',
    class: '',
    semester: '',
    section: '',
    durationMinutes: 30,
    totalMarks: 100,
    passingMarks: 40,
    negativeMarking: false,
    negativeMarkValue: 0,
    startTime: toDateTimeLocal(start),
    endTime: toDateTimeLocal(end),
    shuffleQuestions: true,
    shuffleOptions: true,
    maxViolations: 3,
    attemptsAllowed: 1,
    maxParticipants: 50,
    showCorrectAnswers: false,
    instructions: '',
    rollNumberStart: '',
    rollNumberEnd: ''
  };
}

export default function QuizForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadedQuiz, setLoadedQuiz] = useState(null);

  const loadQuiz = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const response = await quizApi.get(id);
      const quiz = response.data.data.quiz;
      setLoadedQuiz(quiz);
      setForm({
        title: quiz.title || '',
        description: quiz.description || '',
        subject: quiz.subject || '',
        subjectName: quiz.subjectName || quiz.subject || '',
        subjectCode: quiz.subjectCode || '',
        university: quiz.university || '',
        department: quiz.department || '',
        class: quiz.class || '',
        semester: quiz.semester || '',
        section: quiz.section || '',
        durationMinutes: quiz.durationMinutes,
        totalMarks: quiz.totalMarks,
        passingMarks: quiz.passingMarks,
        negativeMarking: Boolean(quiz.negativeMarking),
        negativeMarkValue: quiz.negativeMarkValue || 0,
        startTime: toDateTimeLocal(quiz.startTime),
        endTime: toDateTimeLocal(quiz.endTime),
        shuffleQuestions: Boolean(quiz.shuffleQuestions),
        shuffleOptions: Boolean(quiz.shuffleOptions),
        maxViolations: quiz.maxViolations,
        attemptsAllowed: quiz.attemptsAllowed,
        maxParticipants: quiz.maxParticipants ?? 50,
        showCorrectAnswers: Boolean(quiz.showCorrectAnswers),
        instructions: quiz.instructions || '',
        rollNumberStart: quiz.rollNumberStart || '',
        rollNumberEnd: quiz.rollNumberEnd || ''
      });
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load this quiz.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  useEffect(() => {
    if (isEdit || !user?.subjectName) return;
    setForm((current) => ({
      ...current,
      subject: current.subject || user.subjectName,
      subjectName: current.subjectName || user.subjectName,
      subjectCode: current.subjectCode || user.subjectCode || '',
      university: current.university || user.university || '',
      department: current.department || user.department || '',
      class: current.class || user.class || '',
      semester: current.semester || user.semester || '',
      section: current.section || user.section || ''
    }));
  }, [isEdit, user]);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const preview = useMemo(
    () => ({
      marks: Number(form.totalMarks) || 0,
      questions: loadedQuiz?.questionsCount || 0,
      schedule: form.startTime ? formatDateTime(new Date(form.startTime)) : 'Not set'
    }),
    [form.totalMarks, form.startTime, loadedQuiz]
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const subjectName = form.subjectName.trim() || form.subject.trim();
    const subjectCode = form.subjectCode.trim().toUpperCase();

    if (!subjectName) {
      setError('Subject name is required.');
      return;
    }
    if (!/^[A-Za-z]{2,12}-\d{2,4}$/.test(subjectCode)) {
      setError('Subject code must look like DBMS-301.');
      return;
    }
    if (!form.university.trim()) {
      setError('University is required.');
      return;
    }
    if (!form.department.trim()) {
      setError('Department is required.');
      return;
    }
    if (!form.class.trim()) {
      setError('Academic year / class is required.');
      return;
    }
    if (!form.semester.trim()) {
      setError('Semester is required.');
      return;
    }
    if (!form.section.trim()) {
      setError('Section is required.');
      return;
    }
    const startRoll = form.rollNumberStart.trim().toUpperCase();
    const endRoll = form.rollNumberEnd.trim().toUpperCase();
    if (!startRoll || !endRoll) {
      setError('Both starting and ending roll numbers are required.');
      return;
    }
    if (!/^.+-\d+$/.test(startRoll) || !/^.+-\d+$/.test(endRoll)) {
      setError('Invalid roll number format.');
      return;
    }
    const startPrefix = startRoll.replace(/-\d+$/, '');
    const endPrefix = endRoll.replace(/-\d+$/, '');
    if (startPrefix !== endPrefix) {
      setError('Starting and ending roll numbers must have the same prefix.');
      return;
    }
    const startSuffix = Number(startRoll.match(/-(\d+)$/)[1]);
    const endSuffix = Number(endRoll.match(/-(\d+)$/)[1]);
    if (startSuffix > endSuffix) {
      setError('Starting roll number cannot be greater than ending roll number.');
      return;
    }
    if (Number(form.passingMarks) > Number(form.totalMarks)) {
      setError('Passing marks cannot exceed total marks.');
      return;
    }
    if (form.startTime && form.endTime && new Date(form.endTime) <= new Date(form.startTime)) {
      setError('End time must be after start time.');
      return;
    }
    if (form.negativeMarking && Number(form.negativeMarkValue) <= 0) {
      setError('Enter a negative mark value greater than zero, or disable negative marking.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      subject: subjectName,
      subjectName,
      subjectCode,
      university: form.university.trim() || undefined,
      department: form.department.trim() || undefined,
      class: form.class.trim() || undefined,
      semester: form.semester.trim() || undefined,
      section: form.section.trim() || undefined,
      durationMinutes: Number(form.durationMinutes),
      totalMarks: Number(form.totalMarks),
      passingMarks: Number(form.passingMarks),
      negativeMarking: form.negativeMarking,
      negativeMarkValue: form.negativeMarking ? Number(form.negativeMarkValue) : 0,
      startTime: toIsoString(form.startTime),
      endTime: toIsoString(form.endTime),
      shuffleQuestions: form.shuffleQuestions,
      shuffleOptions: form.shuffleOptions,
      maxViolations: Number(form.maxViolations),
      attemptsAllowed: Number(form.attemptsAllowed),
      maxParticipants: Number(form.maxParticipants),
       showCorrectAnswers: form.showCorrectAnswers,
       instructions: form.instructions.trim(),
       rollNumberStart: startRoll,
       rollNumberEnd: endRoll
     };

    setSaving(true);
    try {
      if (isEdit) {
        await quizApi.update(id, payload);
        toast.success('Quiz settings updated.', { title: 'Quiz saved' });
        navigate('/teacher/quizzes');
      } else {
        const response = await quizApi.create(payload);
        const created = response.data.data.quiz;
        toast.success('Quiz created. Add questions before publishing.', { title: 'Quiz created' });
        navigate(`/teacher/quizzes/${created.id}/questions`, { replace: true });
      }
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to save this quiz.');
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <SectionLoader label="Loading quiz settings…" />;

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
        {loadedQuiz ? (
          <div className="flex items-center gap-2">
            <Badge tone={loadedQuiz.isPublished ? 'success' : 'neutral'} dot>
              {loadedQuiz.isPublished ? 'Published' : 'Draft'}
            </Badge>
            <Badge tone="info">{loadedQuiz.questionsCount} questions</Badge>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
            {isEdit ? 'Edit assessment' : 'New assessment'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
            {isEdit ? form.title || 'Quiz settings' : 'Create a quiz'}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-500">
            Configure the schedule, scoring, attempt limits, and examination integrity rules.
          </p>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Basic information"
              description="Give students a clear title and description."
              action={<FileText className="h-4 w-4 text-ink-400" />}
            />
            <CardBody className="space-y-4">
              <Input
                label="Quiz title"
                placeholder="e.g. Data Structures Midterm"
                value={form.title}
                onChange={(event) => update('title', event.target.value)}
                maxLength={150}
                required
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Subject name"
                  placeholder="Computer Science"
                  value={form.subjectName}
                  onChange={(event) => {
                    update('subjectName', event.target.value);
                    update('subject', event.target.value);
                  }}
                  maxLength={100}
                  required
                />
                <Input
                  label="Subject code"
                  placeholder="CS-301"
                  value={form.subjectCode}
                  onChange={(event) => update('subjectCode', event.target.value)}
                  hint="e.g. DBMS-301"
                  required
                />
                <Input
                  label="Duration (minutes)"
                  type="number"
                  min="1"
                  max="600"
                  value={form.durationMinutes}
                  onChange={(event) => update('durationMinutes', event.target.value)}
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="University"
                  placeholder="University of Sahiwal"
                  value={form.university}
                  onChange={(event) => update('university', event.target.value)}
                  maxLength={120}
                  required
                />
                <Input
                  label="Department"
                  placeholder="Software Engineering"
                  value={form.department}
                  onChange={(event) => update('department', event.target.value)}
                  maxLength={120}
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Class"
                  placeholder="B.Tech CSE"
                  value={form.class}
                  onChange={(event) => update('class', event.target.value)}
                  required
                />
                <Input
                  label="Semester"
                  placeholder="4"
                  value={form.semester}
                  onChange={(event) => update('semester', event.target.value)}
                  required
                />
                <Input
                  label="Section"
                  placeholder="A"
                  value={form.section}
                  onChange={(event) => update('section', event.target.value)}
                  required
                />
              </div>
              <Textarea
                label="Description"
                placeholder="A short summary of the topics covered by this assessment."
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                maxLength={2000}
                rows={3}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Student Roll Number Access Control"
              description="Allow students whose roll numbers fall in this range."
            />
            <CardBody className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Starting roll number"
                  placeholder="BSSE-E1-24-1"
                  value={form.rollNumberStart}
                  onChange={(event) => update('rollNumberStart', event.target.value)}
                  required
                />
                <Input
                  label="Ending roll number"
                  placeholder="BSSE-E1-24-50"
                  value={form.rollNumberEnd}
                  onChange={(event) => update('rollNumberEnd', event.target.value)}
                  required
                />
              </div>
              {form.rollNumberStart.trim() && form.rollNumberEnd.trim() ? (
                <p className="rounded-lg bg-brand-50 px-3 py-2 text-[11px] leading-relaxed text-brand-800">
                  Allowed roll number range: {form.rollNumberStart.trim().toUpperCase()} to{' '}
                  {form.rollNumberEnd.trim().toUpperCase()}
                </p>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Schedule"
              description="Students can only start the quiz during this window."
              action={<CalendarClock className="h-4 w-4 text-ink-400" />}
            />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Start time"
                type="datetime-local"
                value={form.startTime}
                onChange={(event) => update('startTime', event.target.value)}
                required
              />
              <Input
                label="End time"
                type="datetime-local"
                value={form.endTime}
                onChange={(event) => update('endTime', event.target.value)}
                required
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Marks & scoring"
              description="Marks are always recalculated on the server after submission."
              action={<Sparkles className="h-4 w-4 text-ink-400" />}
            />
            <CardBody className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Total marks"
                  type="number"
                  min="1"
                  step="0.5"
                  value={form.totalMarks}
                  onChange={(event) => update('totalMarks', event.target.value)}
                  required
                />
                <Input
                  label="Passing marks"
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.passingMarks}
                  onChange={(event) => update('passingMarks', event.target.value)}
                  required
                />
              </div>
              <Checkbox
                label="Enable negative marking"
                description="Deduct marks for each incorrect answer. Unanswered questions are not penalised."
                checked={form.negativeMarking}
                onChange={(event) => update('negativeMarking', event.target.checked)}
              />
              {form.negativeMarking ? (
                <Input
                  label="Negative mark value"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.negativeMarkValue}
                  onChange={(event) => update('negativeMarkValue', event.target.value)}
                  hint="Marks deducted per incorrect answer."
                  required
                />
              ) : null}
              <Checkbox
                label="Show answer explanations after submission"
                description="Correct answers are always shown on the result page after submission. Enable this to also reveal explanations."
                checked={form.showCorrectAnswers}
                onChange={(event) => update('showCorrectAnswers', event.target.checked)}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Security & attempts"
              description="Configure anti-cheating limits and attempt permissions."
              action={<ShieldAlert className="h-4 w-4 text-ink-400" />}
            />
            <CardBody className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Maximum violations"
                  type="number"
                  min="0"
                  max="20"
                  value={form.maxViolations}
                  onChange={(event) => update('maxViolations', event.target.value)}
                  hint="Auto-submit after this many recorded violations. Set 0 to disable the limit."
                />
                <Input
                  label="Attempts allowed"
                  type="number"
                  min="1"
                  max="10"
                  value={form.attemptsAllowed}
                  onChange={(event) => update('attemptsAllowed', event.target.value)}
                  hint="How many times a student may attempt this quiz."
                />
                <Input
                  label="Maximum participants"
                  type="number"
                  min="1"
                  value={form.maxParticipants}
                  onChange={(event) => update('maxParticipants', event.target.value)}
                  hint="Maximum number of eligible students who can start this quiz."
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Checkbox
                  label="Randomize question order"
                  description="Each student receives questions in a different order."
                  checked={form.shuffleQuestions}
                  onChange={(event) => update('shuffleQuestions', event.target.checked)}
                />
                <Checkbox
                  label="Randomize answer options"
                  description="Answer choices are shuffled for each attempt."
                  checked={form.shuffleOptions}
                  onChange={(event) => update('shuffleOptions', event.target.checked)}
                />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Instructions" description="Optional guidance shown before the exam." />
            <CardBody>
              <Textarea
                label="Instructor instructions"
                placeholder="Attempt all questions. Do not switch tabs or exit fullscreen."
                value={form.instructions}
                onChange={(event) => update('instructions', event.target.value)}
                maxLength={2000}
                rows={4}
              />
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="sticky top-24">
            <CardHeader title="Quiz summary" description="Review before saving." />
            <CardBody className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-500">Questions</span>
                <span className="font-semibold text-ink-900">
                  {loadedQuiz ? loadedQuiz.questionsCount : 0}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-500">Duration</span>
                <span className="font-semibold text-ink-900">
                  {formatDurationMinutes(form.durationMinutes)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-500">Marks</span>
                <span className="font-semibold text-ink-900">
                  {preview.marks} total · {form.passingMarks} pass
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-500">Attempts</span>
                <span className="font-semibold text-ink-900">{form.attemptsAllowed}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-500">Violation limit</span>
                <span className="font-semibold text-ink-900">
                  {Number(form.maxViolations) > 0 ? form.maxViolations : 'Disabled'}
                </span>
              </div>
              <div className="border-t border-ink-100 pt-3">
                <p className="text-[11px] uppercase tracking-wider text-ink-400">Starts</p>
                <p className="mt-1 text-xs font-medium text-ink-700">{preview.schedule}</p>
                <p className="mt-2 text-[11px] uppercase tracking-wider text-ink-400">Ends</p>
                <p className="mt-1 text-xs font-medium text-ink-700">
                  {form.endTime ? formatDateTime(new Date(form.endTime)) : 'Not set'}
                </p>
              </div>
              <div className="space-y-2 pt-2">
                <Button type="submit" className="w-full" icon={isEdit ? Save : ListChecks} loading={saving}>
                  {isEdit ? 'Save changes' : 'Create & add questions'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate('/teacher/quizzes')}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </div>
              {!isEdit ? (
                <p className="rounded-lg bg-brand-50 px-3 py-2 text-[11px] leading-relaxed text-brand-800">
                  The quiz is saved as a draft. Add at least one question before publishing.
                </p>
              ) : null}
            </CardBody>
          </Card>
          <div className="flex items-start gap-2 rounded-xl border border-ink-200 bg-white p-3.5 shadow-card">
            <Settings2 className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
            <p className="text-[11px] leading-relaxed text-ink-500">
              Changes to the schedule affect new attempts. Active attempts keep the duration and
              violation limit that existed when they started.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
