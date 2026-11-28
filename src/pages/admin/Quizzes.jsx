import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpenCheck,
  Eye,
  EyeOff,
  ListChecks,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2
} from 'lucide-react';
import { quizApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Input, Select } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import {
  availabilityMeta,
  formatDateTime,
  formatDurationMinutes
} from '../../utils/format.js';

export default function AdminQuizzes() {
  const toast = useToast();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await quizApi.list({ limit: 100 });
      setQuizzes(response.data.data.quizzes || []);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load quizzes.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      all: quizzes.length,
      published: quizzes.filter((quiz) => quiz.isPublished).length,
      draft: quizzes.filter((quiz) => !quiz.isPublished).length,
      active: quizzes.filter((quiz) => quiz.availability === 'active').length
    }),
    [quizzes]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return quizzes.filter((quiz) => {
      const matchesSearch =
        !term ||
        quiz.title.toLowerCase().includes(term) ||
        quiz.subject.toLowerCase().includes(term);
      const matchesStatus =
        status === 'all' ||
        (status === 'published' && quiz.isPublished) ||
        (status === 'draft' && !quiz.isPublished) ||
        (status === 'active' && quiz.availability === 'active');
      return matchesSearch && matchesStatus;
    });
  }, [quizzes, search, status]);

  const togglePublish = async (quiz) => {
    setBusyId(quiz.id);
    try {
      const response = await quizApi.publish(quiz.id);
      const updated = response.data.data.quiz;
      setQuizzes((current) =>
        current.map((item) =>
          item.id === quiz.id
            ? { ...item, isPublished: updated.isPublished, availability: updated.availability }
            : item
        )
      );
      toast.success(response.data.message, { title: 'Quiz updated' });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to change quiz status.'));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await quizApi.remove(deleteTarget.id);
      setQuizzes((current) => current.filter((quiz) => quiz.id !== deleteTarget.id));
      toast.success('Quiz and all related records were deleted.', { title: 'Quiz deleted' });
      setDeleteTarget(null);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to delete this quiz.'));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <SectionLoader label="Loading quiz management…" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assessment management"
        title="Quizzes"
        subtitle="Create assessments, manage questions, publish schedules, and review performance."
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

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { key: 'all', label: 'All quizzes', value: counts.all, tone: 'brand' },
          { key: 'published', label: 'Published', value: counts.published, tone: 'emerald' },
          { key: 'draft', label: 'Drafts', value: counts.draft, tone: 'neutral' },
          { key: 'active', label: 'Live now', value: counts.active, tone: 'amber' }
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setStatus(item.key)}
            className={`rounded-xl border bg-white px-4 py-3 text-left shadow-card transition hover:border-brand-300 ${
              status === item.key ? 'border-brand-400 ring-2 ring-brand-500/10' : 'border-ink-200/80'
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
              {item.label}
            </p>
            <p className="mt-1 font-display text-xl font-extrabold text-ink-900">{item.value}</p>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-ink-200/80 bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-[minmax(0,320px)_170px]">
            <Input
              icon={Search}
              placeholder="Search quiz title or subject…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search quizzes"
            />
            <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter quizzes">
              <option value="all">All quizzes</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
              <option value="active">Live now</option>
            </Select>
          </div>
          <p className="text-xs text-ink-400">
            {filtered.length} {filtered.length === 1 ? 'quiz' : 'quizzes'}
          </p>
        </div>

        {error ? (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
        ) : null}

        {filtered.length === 0 ? (
          <EmptyState
            icon={BookOpenCheck}
            title={quizzes.length === 0 ? 'No quizzes created yet' : 'No matching quizzes'}
            description={
              quizzes.length === 0
                ? 'Create your first assessment, add questions, then publish it for students.'
                : 'Try a different search term or status filter.'
            }
            action={
              quizzes.length === 0 ? (
                <Button size="sm" icon={Plus} onClick={() => navigate('/teacher/quizzes/new')}>
                  Create quiz
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setStatus('all');
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <div className="table-scroll">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50/60 text-[11px] uppercase tracking-wider text-ink-400">
                  <th className="px-5 py-3 font-semibold">Quiz</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Schedule</th>
                  <th className="px-5 py-3 font-semibold">Questions</th>
                  <th className="px-5 py-3 font-semibold">Activity</th>
                  <th className="px-5 py-3 font-semibold">Owner</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {filtered.map((quiz) => {
                  const availability = availabilityMeta[quiz.availability] || availabilityMeta.draft;
                  return (
                    <tr key={quiz.id} className="transition hover:bg-ink-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink-900">{quiz.title}</p>
                        <p className="mt-0.5 text-xs text-ink-400">
                          {quiz.subject} A� {quiz.totalMarks} marks A� {formatDurationMinutes(quiz.durationMinutes)}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <Badge tone={availability.tone} dot>
                            {availability.label}
                          </Badge>
                          <span className="text-[10px] text-ink-400">
                            {quiz.isPublished ? 'Published' : 'Draft'}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-500">
                        <p>{formatDateTime(quiz.startTime)}</p>
                        <p className="mt-0.5">to {formatDateTime(quiz.endTime)}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-ink-800">{quiz.questionsCount}</span>
                        <span className="ml-1 text-[11px] text-ink-400">questions</span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-500">
                        <p>{quiz.attemptsCount || 0} attempts</p>
                        <p className="mt-0.5">{quiz.submissionsCount || 0} submissions</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-500">{quiz.createdBy?.name || 'Instructor'}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/teacher/quizzes/${quiz.id}/questions`)}
                            className="rounded-md p-1.5 text-ink-400 transition hover:bg-brand-50 hover:text-brand-600"
                            title="Manage questions"
                          >
                            <ListChecks className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/teacher/quizzes/${quiz.id}/statistics`)}
                            className="rounded-md p-1.5 text-ink-400 transition hover:bg-violet-50 hover:text-violet-600"
                            title="View statistics"
                          >
                            <BarChart3 className="h-4 w-4" />
                          </button>
                          {quiz.isOwner ? (
                            <>
                              <button
                                type="button"
                                onClick={() => navigate(`/teacher/quizzes/${quiz.id}/edit`)}
                                className="rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-800"
                                title="Edit quiz"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => togglePublish(quiz)}
                                disabled={busyId === quiz.id}
                                className="rounded-md p-1.5 text-ink-400 transition hover:bg-amber-50 hover:text-amber-600 disabled:opacity-50"
                                title={quiz.isPublished ? 'Move to draft' : 'Publish quiz'}
                              >
                                {quiz.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(quiz)}
                                className="rounded-md p-1.5 text-ink-400 transition hover:bg-rose-50 hover:text-rose-600"
                                title="Delete quiz"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this quiz?"
        description="This action cannot be undone."
        icon={Trash2}
        iconTone="rose"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>
              Delete quiz
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-600">
          You are about to permanently delete{' '}
          <span className="font-semibold text-ink-900">{deleteTarget?.title}</span>. All questions,
          attempts, results, and violation records associated with this quiz will also be removed.
        </p>
      </Modal>
    </div>
  );
}

