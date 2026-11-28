import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  ListChecks,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  UserCheck,
  UsersRound,
  X
} from 'lucide-react';
import { questionApi, quizApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import PdfExtractionCard from '../../components/PdfExtractionCard.jsx';
import PdfUploadCard from '../../components/PdfUploadCard.jsx';
import { Card, CardBody, CardHeader } from '../../components/ui/Card.jsx';
import { Input, Textarea } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import { availabilityMeta, cn } from '../../utils/format.js';

const letters = 'ABCDEF';

function isExtractionPending(quiz) {
  return (
    quiz?.extractionStatus === 'processing' ||
    (quiz?.extractionStatus === 'ready' && !quiz.extractionValidated)
  );
}

const blankForm = {
  text: '',
  options: ['', '', '', ''],
  correctOptionIndex: 0,
  explanation: ''
};

export default function QuizQuestions() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [studentListOpen, setStudentListOpen] = useState(false);
  const [studentListFile, setStudentListFile] = useState(null);
  const [studentListStudents, setStudentListStudents] = useState([]);
  const [studentListStatus, setStudentListStatus] = useState(null);
  const [studentListExtracting, setStudentListExtracting] = useState(false);
  const [studentListConfirming, setStudentListConfirming] = useState(false);
  const [studentListUploading, setStudentListUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [quizResponse, questionResponse] = await Promise.all([
        quizApi.get(id),
        quizApi.listQuestions(id)
      ]);
      setQuiz(quizResponse.data.data.quiz);
      setQuestions(questionResponse.data.data.questions || []);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load quiz questions.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...blankForm, options: ['', '', '', ''] });
    setEditorOpen(true);
  };

  const openEdit = (question) => {
    setEditing(question);
    setForm({
      text: question.text,
      options: question.options.map((option) => option.text),
      correctOptionIndex: question.correctOptionIndex,
      explanation: question.explanation || ''
    });
    setEditorOpen(true);
  };

  const updateOption = (index, value) => {
    setForm((current) => ({
      ...current,
      options: current.options.map((option, optionIndex) => (optionIndex === index ? value : option))
    }));
  };

  const addOption = () => {
    setForm((current) =>
      current.options.length >= 6
        ? current
        : { ...current, options: [...current.options, ''] }
    );
  };

  const removeOption = (index) => {
    setForm((current) => {
      if (current.options.length <= 2) return current;
      const options = current.options.filter((_option, optionIndex) => optionIndex !== index);
      let correctOptionIndex = current.correctOptionIndex;
      if (correctOptionIndex === index) correctOptionIndex = 0;
      else if (correctOptionIndex > index) correctOptionIndex -= 1;
      return { ...current, options, correctOptionIndex };
    });
  };

  const saveQuestion = async (event) => {
    event.preventDefault();
    if (!form.text.trim()) {
      toast.error('Question text is required.');
      return;
    }
    if (form.options.length < 2) {
      toast.error('Provide at least two answer options.');
      return;
    }
    if (form.options.some((option) => !option.trim())) {
      toast.error('Fill in every option or remove the empty ones.');
      return;
    }
    const options = form.options.map((option) => option.trim());
    if (form.correctOptionIndex >= options.length) {
      toast.error('Select a valid correct option.');
      return;
    }

    const payload = {
      text: form.text.trim(),
      options: options.map((text) => ({ text })),
      correctOptionIndex: form.correctOptionIndex,
      explanation: form.explanation.trim()
    };

    setSaving(true);
    try {
      if (editing) {
        await questionApi.update(editing.id, payload);
        toast.success('Question updated.', { title: 'Saved' });
      } else {
        await quizApi.createQuestion(id, payload);
        toast.success('Question added to the quiz.', { title: 'Saved' });
      }
      setEditorOpen(false);
      await load();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to save this question.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await questionApi.remove(deleteTarget.id);
      setQuestions((current) => current.filter((question) => question.id !== deleteTarget.id));
      setQuiz((current) =>
        current ? { ...current, questionsCount: Math.max(0, current.questionsCount - 1) } : current
      );
      toast.success('Question deleted.', { title: 'Removed' });
      setDeleteTarget(null);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to delete this question.'));
    } finally {
      setDeleting(false);
    }
  };

  const togglePublish = async () => {
    if (!quiz.isPublished && isExtractionPending(quiz)) {
      toast.error(
        quiz.extractionStatus === 'processing'
          ? 'Question extraction is still running. Wait for it to finish before publishing.'
          : 'Review and validate the extracted questions before publishing this quiz.'
      );
      return;
    }
    if (!quiz.isPublished && questions.length === 0) {
      toast.error('Add at least one multiple-choice question before publishing this quiz.');
      return;
    }
    const missingAcademic = [];
    if (!quiz.university) missingAcademic.push('University');
    if (!quiz.department) missingAcademic.push('Department');
    if (!quiz.class) missingAcademic.push('Academic year / class');
    if (!quiz.semester) missingAcademic.push('Semester');
    if (!quiz.section) missingAcademic.push('Section');
    if (!quiz.subjectName) missingAcademic.push('Subject name');
    if (missingAcademic.length > 0) {
      toast.error(`Cannot publish: ${missingAcademic.join(', ')} are required. Edit the quiz settings first.`);
      return;
    }
    setPublishing(true);
    try {
      const response = await quizApi.publish(id);
      const updated = response.data.data.quiz;
      setQuiz((current) => ({ ...current, ...updated }));
      toast.success(response.data.message, { title: 'Quiz updated' });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to change quiz status.'));
    } finally {
      setPublishing(false);
    }
  };

  const handleStudentListFileChange = (event) => {
    setStudentListFile(event.target.files?.[0] || null);
  };

  const handleStudentListUpload = async (event) => {
    event.preventDefault();
    if (!studentListFile) {
      toast.error('Please select a PDF file.');
      return;
    }
    setStudentListUploading(true);
    try {
      const response = await quizApi.uploadStudentListPdf(id, studentListFile);
      setStudentListStatus(response.data.data.quiz);
      toast.success('Student list PDF uploaded.', { title: 'Upload complete' });
      setStudentListOpen(true);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to upload student list PDF.'));
    } finally {
      setStudentListUploading(false);
    }
  };

  const handleStudentListExtract = async () => {
    setStudentListExtracting(true);
    try {
      const response = await quizApi.extractStudentList(id);
      setStudentListStudents(response.data.data.students || []);
      setQuiz((current) => ({ ...current, ...response.data.data.quiz }));
      toast.success(
        `Extracted ${response.data.data.count} student(s). Review and confirm below.`,
        { title: 'Extraction complete' }
      );
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to extract student list from PDF.'));
    } finally {
      setStudentListExtracting(false);
    }
  };

  const handleStudentListConfirm = async () => {
    if (studentListStudents.length === 0) {
      toast.error('No students to confirm.');
      return;
    }
    setStudentListConfirming(true);
    try {
      const response = await quizApi.confirmStudentList(id, { students: studentListStudents });
      setQuiz((current) => ({ ...current, ...response.data.data.quiz }));
      setStudentListStatus(response.data.data.quiz);
      toast.success(response.data.message, { title: 'Student list confirmed' });
      setStudentListOpen(false);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to confirm student list.'));
    } finally {
      setStudentListConfirming(false);
    }
  };

  const updateStudentName = (index, value) => {
    setStudentListStudents((current) =>
      current.map((s, i) => (i === index ? { ...s, name: value } : s))
    );
  };

  const updateStudentRollNumber = (index, value) => {
    setStudentListStudents((current) =>
      current.map((s, i) => (i === index ? { ...s, rollNumber: value } : s))
    );
  };

  const removeStudentFromList = (index) => {
    setStudentListStudents((current) => current.filter((_, i) => i !== index));
  };

  if (loading) return <SectionLoader label="Loading question bank…" />;

  if (!quiz) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-card">
        <p className="text-sm text-rose-700">{error || 'Quiz not found.'}</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate('/teacher/quizzes')}>
          Back to quizzes
        </Button>
      </div>
    );
  }

  const availability = availabilityMeta[quiz.availability] || availabilityMeta.draft;
  const extractionPending = isExtractionPending(quiz);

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
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" icon={BarChart3} onClick={() => navigate(`/teacher/quizzes/${id}/statistics`)}>
            Statistics
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={UsersRound}
            onClick={() => navigate(`/teacher/quizzes/${id}/authorized-students`)}
          >
            Authorized students
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={RotateCcw}
            onClick={() => navigate(`/teacher/quizzes/${id}/attempt-history`)}
          >
            Attempt history
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Pencil}
            onClick={() => navigate(`/teacher/quizzes/${id}/edit`)}
          >
            Edit settings
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={availability.tone} dot>
              {availability.label}
            </Badge>
            <Badge tone={quiz.isPublished ? 'success' : 'neutral'}>
              {quiz.isPublished ? 'Published' : 'Draft'}
            </Badge>
            <Badge tone="info">{quiz.subject}</Badge>
            {quiz.extractionStatus === 'processing' ? (
              <Badge tone="warning" dot>
                Extracting PDF…
              </Badge>
            ) : null}
            {quiz.extractionStatus === 'ready' && !quiz.extractionValidated ? (
              <Badge tone="warning" dot>
                Extraction needs validation
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
            {quiz.title}
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {questions.length} question{questions.length === 1 ? '' : 's'} · {quiz.totalMarks} total marks ·
            passing {quiz.passingMarks}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
          <Button
            variant={quiz.isPublished ? 'outline' : 'success'}
            size="sm"
            icon={quiz.isPublished ? EyeOff : Eye}
            loading={publishing}
            onClick={togglePublish}
            disabled={!quiz.isPublished && (questions.length === 0 || extractionPending)}
            title={
              !quiz.isPublished && extractionPending
                ? 'Validate the extracted questions before publishing'
                : !quiz.isPublished && questions.length === 0
                  ? 'Add at least one question before publishing'
                  : undefined
            }
          >
            {quiz.isPublished ? 'Unpublish' : 'Publish quiz'}
          </Button>
          <Button size="sm" icon={Plus} onClick={openCreate}>
            Add question
          </Button>
        </div>
      </div>

      {!quiz.isPublished && extractionPending ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <HelpCircle className="h-4 w-4 shrink-0 text-amber-600" />
          <span className="flex-1">
            {quiz.extractionStatus === 'processing'
              ? 'Questions are being extracted from the PDF. Publishing will be available after you review and validate the preview.'
              : 'Questions were extracted from the PDF. Review them in the preview below and click Validate & import before publishing.'}
          </span>
        </div>
      ) : null}

      {!quiz.isPublished && !extractionPending ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
          <HelpCircle className="h-4 w-4 shrink-0 text-brand-600" />
          <span className="flex-1">
            {questions.length === 0
              ? 'Upload a quiz PDF below to extract questions automatically, or add a multiple-choice question manually. Publishing requires at least one question.'
              : 'This quiz is still a draft. Publish it when your questions and schedule are ready.'}
          </span>
          {questions.length === 0 ? (
            <Button size="sm" variant="soft" icon={Plus} onClick={openCreate}>
              Add question
            </Button>
          ) : (
            <Button size="sm" variant="soft" onClick={togglePublish} loading={publishing}>
              Publish now
            </Button>
          )}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : null}

      <PdfExtractionCard
        quiz={quiz}
        onChange={(updated) => setQuiz((current) => ({ ...current, ...updated }))}
        onImported={load}
      />

      <PdfUploadCard
        quiz={quiz}
        onChange={(updated) => setQuiz((current) => ({ ...current, ...updated }))}
      />

      {quiz?.studentListPdfFileName || studentListStatus?.studentListPdf ? (
        <Card>
          <CardHeader
            title="Student List Authorization"
            description="Upload a PDF containing student names and roll numbers to authorize them for this quiz."
            action={
              quiz?.studentListExtractionStatus === 'confirmed' ? (
                <Badge tone="success">Authorized</Badge>
              ) : quiz?.studentListExtractionStatus === 'ready' ? (
                <Badge tone="warning">Extracted - Confirm required</Badge>
              ) : quiz?.studentListExtractionStatus === 'processing' ? (
                <Badge tone="neutral">Processing</Badge>
              ) : null
            }
          />
          <CardBody className="space-y-4">
            {!quiz?.studentListPdfFileName && (
              <form onSubmit={handleStudentListUpload} className="space-y-3">
                <Input
                  label="Student List PDF"
                  type="file"
                  accept=".pdf"
                  onChange={handleStudentListFileChange}
                  required
                />
                <Button type="submit" loading={studentListUploading} disabled={studentListUploading}>
                  Upload Student List PDF
                </Button>
              </form>
            )}
            {quiz?.studentListPdfFileName && !quiz?.studentListExtracted && !studentListExtracting ? (
              <div className="space-y-3">
                <p className="text-sm text-ink-600">
                  PDF uploaded: <span className="font-semibold">{quiz.studentListPdfOriginalName}</span>
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  icon={FileText}
                  loading={studentListExtracting}
                  onClick={handleStudentListExtract}
                  disabled={studentListExtracting}
                >
                  Extract Students from PDF
                </Button>
              </div>
) : null}
            {studentListExtracting ? (
              <div className="rounded-lg border border-brand-100 bg-brand-50/60 p-3 text-sm text-brand-900">
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                  Extracting
                </p>
                <p className="mt-1">Reading student names and roll numbers from the PDF…</p>
              </div>
            ) : null}
            {studentListStudents.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-ink-700">
                  Extracted {studentListStudents.length} student(s). Review and edit below:
                </p>
                <div className="max-h-64 overflow-y-auto border border-ink-200 rounded-lg">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink-100 bg-ink-50 text-[11px] uppercase tracking-wider text-ink-400">
                        <th className="px-4 py-2 font-semibold">Name</th>
                        <th className="px-4 py-2 font-semibold">Roll Number</th>
                        <th className="px-4 py-2 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink-100">
                      {studentListStudents.map((student, index) => (
                        <tr key={index} className="hover:bg-ink-50">
                          <td className="px-4 py-2">
                            <Input
                              value={student.name}
                              onChange={(event) => updateStudentName(index, event.target.value)}
                              wrapperClassName="w-full"
                              aria-label={`Student ${index + 1} name`}
                            />
                          </td>
                          <td className="px-4 py-2">
                            <Input
                              value={student.rollNumber}
                              onChange={(event) => updateStudentRollNumber(index, event.target.value)}
                              wrapperClassName="w-full"
                              aria-label={`Student ${index + 1} roll number`}
                            />
                          </td>
                          <td className="px-4 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => removeStudentFromList(index)}
                              className="text-ink-400 hover:text-rose-600"
                              title="Remove student"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={UserCheck}
                  loading={studentListConfirming}
                  onClick={handleStudentListConfirm}
                  disabled={studentListConfirming || studentListStudents.length === 0}
                >
                  Confirm and Authorize Students
                </Button>
              </div>
            )}
            {quiz?.studentListExtractionStatus === 'failed' && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                Extraction failed. Please ensure the PDF contains readable text with student names and roll numbers.
              </div>
            )}
            {quiz?.studentListExtractionStatus === 'confirmed' && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                <p className="font-semibold">
                  {quiz.authorizedStudentsCount} student(s) authorized for this quiz.
                </p>
              </div>
            )}
          </CardBody>
        </Card>
      ) : null}

      {questions.length === 0 ? (
        <div className="rounded-2xl border border-ink-200/80 bg-white shadow-card">
          <EmptyState
            icon={ListChecks}
            title="No questions added yet"
            description="Upload a PDF above to extract questions automatically, or add a multiple-choice question manually."
            action={
              <Button icon={Plus} size="sm" onClick={openCreate}>
                Add first question
              </Button>
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((question, index) => (
            <div key={question.id} className="rounded-2xl border border-ink-200/80 bg-white p-5 shadow-card">
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-xs font-bold text-ink-600">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-sm font-semibold leading-relaxed text-ink-900">{question.text}</p>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(question)}
                        className="rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-800"
                        title="Edit question"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(question)}
                        className="rounded-md p-1.5 text-ink-400 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Delete question"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                    {question.options.map((option) => {
                      const isCorrect = option.index === question.correctOptionIndex;
                      return (
                        <div
                          key={option.index}
                          className={cn(
                            'flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs',
                            isCorrect
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-ink-100 bg-ink-50/60 text-ink-600'
                          )}
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[10px] font-bold">
                            {letters[option.index]}
                          </span>
                          <span className="flex-1">{option.text}</span>
                          {isCorrect ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : null}
                        </div>
                      );
                    })}
                  </div>
                  {question.explanation ? (
                    <p className="mt-2.5 rounded-lg bg-brand-50/60 px-3 py-2 text-xs leading-relaxed text-brand-900">
                      <span className="font-semibold">Explanation: </span>
                      {question.explanation}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? 'Edit question' : 'Add question'}
        description="Provide the question text, answer options, and the single correct answer."
        size="lg"
        icon={editing ? Pencil : Plus}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="question-form" loading={saving}>
              {editing ? 'Save changes' : 'Add question'}
            </Button>
          </>
        }
      >
        <form id="question-form" onSubmit={saveQuestion} className="space-y-4">
          <Textarea
            label="Question text"
            placeholder="What is the time complexity of binary search?"
            value={form.text}
            onChange={(event) => setForm((current) => ({ ...current, text: event.target.value }))}
            rows={3}
            required
          />

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-medium text-ink-700">
                Answer options <span className="text-rose-500">*</span>
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                icon={Plus}
                onClick={addOption}
                disabled={form.options.length >= 6}
              >
                Add option
              </Button>
            </div>
            <div className="space-y-2">
              {form.options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setForm((current) => ({ ...current, correctOptionIndex: index }))}
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition',
                      form.correctOptionIndex === index
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : 'border-ink-200 bg-white text-ink-500 hover:border-emerald-300'
                    )}
                    title="Mark as correct answer"
                  >
                    {form.correctOptionIndex === index ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </button>
                  <Input
                    value={option}
                    placeholder={`Option ${letters[index]}`}
                    onChange={(event) => updateOption(index, event.target.value)}
                    wrapperClassName="flex-1"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    disabled={form.options.length <= 2}
                    className="rounded-md p-2 text-ink-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                    title="Remove option"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-ink-400">
              Click the circle next to an option to mark it as the single correct answer. Current
              correct answer: <span className="font-semibold text-emerald-700">{letters[form.correctOptionIndex]}</span>
            </p>
          </div>

          <Textarea
            label="Explanation (optional)"
            placeholder="Explain why the selected answer is correct. Shown to students when enabled."
            value={form.explanation}
            onChange={(event) => setForm((current) => ({ ...current, explanation: event.target.value }))}
            rows={3}
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this question?"
        description="This action cannot be undone."
        icon={Trash2}
        iconTone="rose"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>
              Delete question
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-600">
          The question will be removed from this quiz. Existing submitted attempts and results keep
          their stored question snapshots.
        </p>
      </Modal>
    </div>
  );
}

