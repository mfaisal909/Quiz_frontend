import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Plus,
  RefreshCw,
  ScanText,
  Sparkles,
  Trash2,
  UploadCloud,
  X
} from 'lucide-react';
import { quizApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import Badge from './ui/Badge.jsx';
import Button from './ui/Button.jsx';
import { Checkbox, Input, Textarea } from './ui/Input.jsx';
import { SectionLoader } from './ui/Spinner.jsx';
import { cn } from '../utils/format.js';

const letters = 'ABCDEF';
const MAX_PDF_BYTES = 10 * 1024 * 1024;

const statusMeta = {
  processing: { tone: 'info', label: 'Extracting…' },
  ready: { tone: 'warning', label: 'Awaiting validation' },
  validated: { tone: 'success', label: 'Validated' },
  failed: { tone: 'danger', label: 'Extraction failed' }
};

function toDraft(questions = []) {
  return questions.map((question, index) => ({
    number: question.number || index + 1,
    text: question.text || '',
    options: (question.options || []).map((option) => option.text || ''),
    correctOptionIndex: question.correctOptionIndex,
    explanation: question.explanation || ''
  }));
}

function questionWarnings(question) {
  const warnings = [];
  if (!question.text.trim()) warnings.push('Question text is empty.');
  if (question.options.length < 2) warnings.push('At least 2 options are required.');
  if (question.options.some((option) => !option.trim())) warnings.push('One or more options are empty.');
  if (
    !Number.isInteger(question.correctOptionIndex) ||
    question.correctOptionIndex < 0 ||
    question.correctOptionIndex >= question.options.length
  ) {
    warnings.push('Select the correct answer.');
  }
  return warnings;
}

export default function PdfExtractionCard({ quiz, onChange, onImported }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const answerKeyInputRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const onImportedRef = useRef(onImported);

  const [file, setFile] = useState(null);
  const [answerKeyFile, setAnswerKeyFile] = useState(null);
  const [extraction, setExtraction] = useState(null);
  const [draftQuestions, setDraftQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    onChangeRef.current = onChange;
    onImportedRef.current = onImported;
  }, [onChange, onImported]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    quizApi
      .latestExtraction(quiz.id)
      .then((response) => {
        if (cancelled) return;
        const next = response.data.data.extraction;
        setExtraction(next);
        setDraftQuestions(next?.status === 'ready' ? toDraft(next.questions) : []);
      })
      .catch((requestError) => {
        if (!cancelled) setError(getErrorMessage(requestError, 'Unable to load extraction status.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [quiz.id, quiz.latestExtraction]);

  useEffect(() => {
    if (extraction?.status !== 'processing') return undefined;

    let cancelled = false;
    const timer = setInterval(async () => {
      try {
        const response = await quizApi.getExtraction(quiz.id, extraction.id);
        if (cancelled) return;
        const next = response.data.data.extraction;
        setExtraction(next);
        if (next.status === 'ready') {
          setDraftQuestions(toDraft(next.questions));
          setError('');
        }
        if (next.status === 'failed') {
          setError(next.error || 'Unable to extract questions from this PDF.');
        }
        if (next.status !== 'processing') {
          clearInterval(timer);
          onChangeRef.current?.(response.data.data.quiz);
        }
      } catch (requestError) {
        if (!cancelled) setError(getErrorMessage(requestError, 'Unable to check extraction progress.'));
      }
    }, 2000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [extraction?.id, extraction?.status, quiz.id]);

  const pickPdf = (event, setSelected, label) => {
    const selected = event.target.files?.[0] || null;
    if (selected && selected.type !== 'application/pdf') {
      toast.error(`Please choose a PDF file for the ${label}.`);
      event.target.value = '';
      setSelected(null);
      return;
    }
    if (selected && selected.size > MAX_PDF_BYTES) {
      toast.error(`The ${label} must be 10 MB or smaller.`);
      event.target.value = '';
      setSelected(null);
      return;
    }
    setSelected(selected);
  };

  const handleFileChange = (event) => pickPdf(event, setFile, 'question PDF');
  const handleAnswerKeyFileChange = (event) =>
    pickPdf(event, setAnswerKeyFile, 'answer key PDF');

  const clearSelectedFiles = () => {
    setFile(null);
    setAnswerKeyFile(null);
    if (inputRef.current) inputRef.current.value = '';
    if (answerKeyInputRef.current) answerKeyInputRef.current.value = '';
  };

  const upload = async () => {
    if (!file && !answerKeyFile) return;
    setUploading(true);
    setError('');
    try {
      const response = await quizApi.extractQuestions(quiz.id, file, answerKeyFile);
      setExtraction(response.data.data.extraction);
      setDraftQuestions([]);
      onChangeRef.current?.(response.data.data.quiz);
      clearSelectedFiles();
      toast.success(
        answerKeyFile
          ? 'PDFs uploaded. Questions and answers are being extracted.'
          : 'PDF uploaded. Questions are being extracted.',
        { title: 'Extraction started' }
      );
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to start PDF extraction.'));
    } finally {
      setUploading(false);
    }
  };

  const extractAttached = async () => {
    setUploading(true);
    setError('');
    try {
      const response = await quizApi.extractQuestions(quiz.id, undefined, answerKeyFile);
      setExtraction(response.data.data.extraction);
      setDraftQuestions([]);
      onChangeRef.current?.(response.data.data.quiz);
      clearSelectedFiles();
      toast.success('Using the attached question PDF. Extraction is starting.', {
        title: 'Extraction started'
      });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to start PDF extraction.'));
    } finally {
      setUploading(false);
    }
  };

  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await quizApi.latestExtraction(quiz.id);
      const next = response.data.data.extraction;
      setExtraction(next);
      setDraftQuestions(next?.status === 'ready' ? toDraft(next.questions) : []);
      onChangeRef.current?.(response.data.data.quiz);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to refresh extraction status.'));
    } finally {
      setLoading(false);
    }
  };

  const updateQuestion = (index, patch) => {
    setDraftQuestions((current) =>
      current.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...patch } : question
      )
    );
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    setDraftQuestions((current) =>
      current.map((question, index) => {
        if (index !== questionIndex) return question;
        return {
          ...question,
          options: question.options.map((option, currentOptionIndex) =>
            currentOptionIndex === optionIndex ? value : option
          )
        };
      })
    );
  };

  const addOption = (questionIndex) => {
    setDraftQuestions((current) =>
      current.map((question, index) =>
        index === questionIndex && question.options.length < 6
          ? { ...question, options: [...question.options, ''] }
          : question
      )
    );
  };

  const removeOption = (questionIndex, optionIndex) => {
    setDraftQuestions((current) =>
      current.map((question, index) => {
        if (index !== questionIndex || question.options.length <= 2) return question;
        const options = question.options.filter(
          (_option, currentOptionIndex) => currentOptionIndex !== optionIndex
        );
        let correctOptionIndex = question.correctOptionIndex;
        if (correctOptionIndex === optionIndex) correctOptionIndex = 0;
        else if (correctOptionIndex > optionIndex) correctOptionIndex -= 1;
        return { ...question, options, correctOptionIndex };
      })
    );
  };

  const removeQuestion = (index) => {
    setDraftQuestions((current) => current.filter((_question, questionIndex) => questionIndex !== index));
  };

  const validateAndImport = async () => {
    if (draftQuestions.length === 0) {
      toast.error('There are no extracted questions to validate.');
      return;
    }

    const invalid = draftQuestions.findIndex((question) => questionWarnings(question).length > 0);
    if (invalid >= 0) {
      toast.error(`Fix the highlighted fields on question ${draftQuestions[invalid].number}.`);
      return;
    }

    setValidating(true);
    try {
      const response = await quizApi.validateExtraction(quiz.id, {
        extractionId: extraction.id,
        replaceExisting,
        questions: draftQuestions.map((question) => ({
          number: question.number,
          text: question.text,
          options: question.options.map((text) => ({ text })),
          correctOptionIndex: question.correctOptionIndex,
          explanation: question.explanation
        }))
      });
      setExtraction(response.data.data.extraction);
      setDraftQuestions([]);
      onChangeRef.current?.(response.data.data.quiz);
      toast.success(response.data.message, { title: 'Questions imported' });
      onImportedRef.current?.(response.data.data.questions);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to validate the extracted questions.'));
    } finally {
      setValidating(false);
    }
  };

  const status = extraction?.status || quiz.extractionStatus || 'none';
  const meta = statusMeta[status];
  const progress = extraction?.progress || { current: 0, total: 0 };
  const progressPercent = progress.total
    ? Math.min(100, Math.round((progress.current / progress.total) * 100))
    : 0;
  const existingCount = quiz.questionsCount || 0;
  const answerKeySource = extraction?.answerKeySource || extraction?.stats?.answerKeySource;
  const answerKeyLabel = extraction?.stats?.answerKeyFound
    ? answerKeySource === 'embedded'
      ? 'In question PDF'
      : answerKeySource === 'ocr'
        ? 'Uploaded · OCR'
        : answerKeySource
          ? 'Uploaded PDF'
          : 'Detected'
    : 'Not found';

  return (
    <div className="rounded-2xl border border-ink-200/80 bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink-900">Automatic question extraction</h2>
            <p className="mt-0.5 max-w-2xl text-xs text-ink-500">
              Upload the question PDF and an optional answer key PDF. We detect numbered questions,
              A–D options, and match the key automatically, including scanned pages via OCR. Review
              the preview, fix anything OCR misread, then validate to add the questions. Publishing
              stays blocked until validation is complete.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {extraction?.source ? (
            <Badge tone={extraction.source === 'ocr' ? 'purple' : 'info'} dot>
              <ScanText className="h-3 w-3" />
              {extraction.source === 'ocr' ? 'Scanned PDF · OCR' : 'Text PDF'}
            </Badge>
          ) : null}
          {meta ? (
            <Badge tone={meta.tone} dot>
              {meta.label}
            </Badge>
          ) : null}
          <Button size="sm" variant="ghost" icon={RefreshCw} onClick={refresh} loading={loading}>
            Refresh
          </Button>
        </div>
      </div>

      {error ? (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
        </div>
      ) : null}

      {loading && !extraction ? (
        <SectionLoader label="Checking for extracted questions…" />
      ) : null}

      {status === 'processing' ? (
        <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-semibold text-brand-900">
              <FileSearch className="h-4 w-4" />
              Reading PDF and extracting questions…
            </p>
            <span className="text-xs font-semibold text-brand-700">
              {progress.total ? `${progress.current} / ${progress.total} pages` : 'Preparing pages…'}
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-brand-100">
            <div
              className={cn(
                'h-full rounded-full bg-brand-500 transition-all duration-500',
                progress.total === 0 && 'w-1/3 animate-pulse'
              )}
              style={progress.total ? { width: `${progressPercent}%` } : undefined}
            />
          </div>
          <p className="mt-2 text-[11px] text-brand-700/80">
            Scanned PDFs can take a little longer because each page is processed with OCR.
          </p>
        </div>
      ) : null}

      {status === 'ready' ? (
        <div className="mt-4 space-y-4">
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Detected</p>
              <p className="mt-0.5 text-lg font-bold text-ink-900">{extraction?.stats?.questionCount || 0} questions</p>
            </div>
            <div className="rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Answers found</p>
              <p className="mt-0.5 text-lg font-bold text-ink-900">{extraction?.stats?.answeredCount || 0}</p>
            </div>
            <div className="rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Answer key</p>
              <p className="mt-0.5 text-sm font-bold text-ink-900">{answerKeyLabel}</p>
              {extraction?.stats?.answerKeyAnswerCount ? (
                <p className="mt-0.5 text-[11px] text-ink-400">
                  {extraction.stats.answerKeyAnswerCount} answer
                  {extraction.stats.answerKeyAnswerCount === 1 ? '' : 's'} parsed
                </p>
              ) : null}
            </div>
          </div>

          {existingCount > 0 ? (
            <Checkbox
              label={`Replace the ${existingCount} existing question${existingCount === 1 ? '' : 's'} in this quiz`}
              description="Leave this unchecked to keep the current questions. Replacing is blocked after students start attempts."
              checked={replaceExisting}
              onChange={(event) => setReplaceExisting(event.target.checked)}
            />
          ) : null}

          <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
            {draftQuestions.map((question, index) => {
              const warnings = questionWarnings(question);
              return (
                <div key={index} className="rounded-xl border border-ink-200 bg-white p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-xs font-bold text-ink-600">
                      {question.number || index + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {warnings.map((warning) => (
                            <Badge key={warning} tone="warning">
                              {warning}
                            </Badge>
                          ))}
                          {warnings.length === 0 ? (
                            <Badge tone="success">
                              <CheckCircle2 className="h-3 w-3" />
                              Ready
                            </Badge>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeQuestion(index)}
                          className="rounded-md p-1.5 text-ink-400 transition hover:bg-rose-50 hover:text-rose-600"
                          title="Remove this question from the import"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <Textarea
                        value={question.text}
                        onChange={(event) => updateQuestion(index, { text: event.target.value })}
                        rows={2}
                        placeholder="Question text"
                        className="text-xs"
                      />

                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {question.options.map((option, optionIndex) => {
                          const isCorrect = question.correctOptionIndex === optionIndex;
                          return (
                            <div key={optionIndex} className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => updateQuestion(index, { correctOptionIndex: optionIndex })}
                                className={cn(
                                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold transition',
                                  isCorrect
                                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                                    : 'border-ink-200 bg-white text-ink-500 hover:border-emerald-300'
                                )}
                                title="Mark as correct answer"
                              >
                                {isCorrect ? <CheckCircle2 className="h-3.5 w-3.5" /> : letters[optionIndex]}
                              </button>
                              <Input
                                value={option}
                                onChange={(event) => updateOption(index, optionIndex, event.target.value)}
                                placeholder={`Option ${letters[optionIndex]}`}
                                className="text-xs"
                                wrapperClassName="flex-1"
                              />
                              <button
                                type="button"
                                onClick={() => removeOption(index, optionIndex)}
                                disabled={question.options.length <= 2}
                                className="rounded-md p-1.5 text-ink-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                                title="Remove option"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {question.options.length < 6 ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          icon={Plus}
                          onClick={() => addOption(index)}
                        >
                          Add option
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {draftQuestions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-ink-200 px-4 py-8 text-center text-sm text-ink-500">
              All extracted questions were removed. Upload the PDF again or add questions manually.
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-100 pt-3">
            <p className="text-xs text-ink-500">
              {draftQuestions.length} question{draftQuestions.length === 1 ? '' : 's'} ready to import.
              The correct answer is marked with a green check.
            </p>
            <Button
              icon={CheckCircle2}
              loading={validating}
              disabled={draftQuestions.length === 0}
              onClick={validateAndImport}
            >
              Validate &amp; import {draftQuestions.length || ''}
            </Button>
          </div>
        </div>
      ) : null}

      {status === 'validated' ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span className="flex-1">
            {extraction?.stats?.questionCount || extraction?.importedQuestionIds?.length || 0} extracted
            question
            {(extraction?.stats?.questionCount || extraction?.importedQuestionIds?.length || 0) === 1
              ? ''
              : 's'}{' '}
            validated and added to this quiz. Publishing is now allowed.
          </span>
        </div>
      ) : null}

      {status !== 'processing' && !loading ? (
        <div className="mt-4 border-t border-ink-100 pt-3">
          <div className="grid gap-2 lg:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                Question PDF
              </span>
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                className="block w-full cursor-pointer rounded-lg border border-ink-200 bg-white px-3 py-2 text-xs text-ink-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-brand-700"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                Answer key PDF <span className="font-normal normal-case text-ink-400">(optional)</span>
              </span>
              <input
                ref={answerKeyInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleAnswerKeyFileChange}
                className="block w-full cursor-pointer rounded-lg border border-ink-200 bg-white px-3 py-2 text-xs text-ink-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-brand-700"
              />
            </label>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              icon={UploadCloud}
              loading={uploading}
              disabled={!file && !answerKeyFile}
              onClick={upload}
            >
              {status === 'none' ? 'Extract questions' : 'Extract from new PDFs'}
            </Button>
            {quiz.pdfUrl && status !== 'ready' ? (
              <Button
                size="sm"
                variant="outline"
                icon={FileSearch}
                loading={uploading}
                onClick={extractAttached}
              >
                Use attached question PDF
              </Button>
            ) : null}
          </div>
          <p className="mt-2 text-[11px] text-ink-400">
            PDF only, up to 10 MB each. Upload both files together for automatic answer matching;
            if no answer key PDF is provided, an answer key inside the question PDF is used. Scanned
            PDFs use OCR.
          </p>
        </div>
      ) : null}
    </div>
  );
}
