import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  Edit3,
  FileText,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserRound,
  UsersRound,
  UserX,
  RotateCcw,
  Clock3
} from 'lucide-react';
import { quizApi, attemptApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Checkbox, Input, Select } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import { formatDate } from '../../utils/format.js';

const blankForm = {
  name: '',
  rollNumber: '',
  university: '',
  department: '',
  class: '',
  semester: '',
  section: '',
  subjectName: '',
  subjectCode: '',
  isActive: true
};

const csvHelpText = `CSV/Excel columns (header row required):
name, roll_number, university, department, class, semester, section, subject_name, subject_code
Example: "Aarav Sharma, CS21001, State University, Computer Science, B.Tech, 3, A, Database Systems, DBMS-301"`;

export default function AuthorizedStudents() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 50 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isActiveFilter, setIsActiveFilter] = useState('');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);

  const [uploadOpen, setUploadOpen] = useState(false);
  [, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const buildParams = useMemo(() => {
    const params = {
      search,
      page,
      limit: 50
    };
    if (isActiveFilter) params.isActive = isActiveFilter;
    return params;
  }, [search, page, isActiveFilter]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await quizApi.listAuthorizedStudents(id, buildParams);
      setStudents(response.data.data.students || []);
      setPagination(response.data.data.pagination);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load authorized students.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [buildParams, id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const openCreate = () => {
    setEditing(null);
    setForm(blankForm);
    setEditorOpen(true);
  };

  const openEdit = (student) => {
    setEditing(student);
    setForm({
      name: student.name,
      rollNumber: student.rollNumber,
      university: student.university || '',
      department: student.department,
      class: student.class,
      semester: student.semester,
      section: student.section,
      subjectName: student.subjectName,
      subjectCode: student.subjectCode,
      isActive: student.isActive
    });
    setEditorOpen(true);
  };

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const saveStudent = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const payload = {
          name: form.name.trim(),
          rollNumber: form.rollNumber.trim(),
          university: form.university.trim() || undefined,
          department: form.department.trim(),
          class: form.class.trim(),
          semester: form.semester.trim(),
          section: form.section.trim(),
          subjectName: form.subjectName.trim(),
          subjectCode: form.subjectCode.trim().toUpperCase(),
          isActive: form.isActive
        };
        await quizApi.addAuthorizedStudent(id, payload);
        toast.success('Authorized student updated.', { title: 'Saved' });
      } else {
        await quizApi.addAuthorizedStudent(id, {
          name: form.name.trim(),
          rollNumber: form.rollNumber.trim(),
          university: form.university.trim() || undefined,
          department: form.department.trim(),
          class: form.class.trim(),
          semester: form.semester.trim(),
          section: form.section.trim(),
          subjectName: form.subjectName.trim(),
          subjectCode: form.subjectCode.trim().toUpperCase(),
          isActive: form.isActive
        });
        toast.success('Student authorized.', { title: 'Authorized' });
      }
      setEditorOpen(false);
      await load();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to save this authorized student.'));
    } finally {
      setSaving(false);
    }
  };

  const handleUploadChange = (event) => {
    setUploadFile(event.target.files?.[0] || null);
    setUploadResult(null);
  };

  const uploadFile = async (event) => {
    if (event) event.preventDefault();
    const fileInput = document.getElementById('authorized-student-file');
    const file = fileInput?.files?.[0] || null;
    if (!file) {
      toast.error('Please select an Excel or CSV file.');
      return;
    }
    setUploading(true);
    try {
      const response = await quizApi.uploadAuthorizedStudents(id, file);
      setUploadResult(response.data.data);
      toast.success(response.data.message, { title: 'Upload complete' });
      document.getElementById('authorized-student-file').value = '';
      await load();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to upload file.'));
    } finally {
      setUploading(false);
    }
  };

  const toggleActive = async (student) => {
    setBusyId(student._id);
    try {
      await quizApi.addAuthorizedStudent(id, {
        ...student,
        isActive: !student.isActive
      });
      setStudents((current) =>
        current.map((item) => (item._id === student._id ? { ...item, isActive: !item.isActive } : item))
      );
      toast.success(student.isActive ? 'Student deactivated.' : 'Student activated.', {
        title: 'Status updated'
      });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to update status.'));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await quizApi.removeAuthorizedStudent(id, deleteTarget._id);
      toast.success('Authorized student removed.', { title: 'Removed' });
      setDeleteTarget(null);
      await load();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to remove this student.'));
    } finally {
      setDeleting(false);
    }
  };

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const response = await quizApi.getAttemptHistory(id);
      setHistory(response.data.data.attempts || []);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to load attempt history.'));
    } finally {
      setHistoryLoading(false);
    }
  }, [id, toast]);

  const resetAttempt = async (attempt) => {
    const confirmed = window.confirm(
      `Are you sure you want to reset this student's attempt? The student will be allowed to attempt this quiz again.\n\nStudent: ${attempt.studentName}\nRoll: ${attempt.rollNumber}\nAttempt: ${attempt.attemptNumber}`
    );
    if (!confirmed) return;

    try {
      await attemptApi.reset(attempt.id);
      toast.success('Attempt reset. The student can attempt again.', { title: 'Reset successful' });
      await loadHistory();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to reset attempt.'));
    }
  };

  const subjectOptions = useMemo(() => {
    const codes = new Set();
    students.forEach((s) => {
      if (s.subjectCode) codes.add(s.subjectCode);
    });
    return Array.from(codes).sort();
  }, [students]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Authorized Students"
        title="Manage Quiz Access"
        subtitle="Control which students can attempt this quiz through the authorized roll number list."
        actions={
          <>
            <Button variant="outline" size="sm" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Button size="sm" icon={Plus} onClick={openCreate}>
              Add student
            </Button>
            <Button size="sm" icon={Upload} onClick={() => setUploadOpen(true)}>
              Upload Excel/CSV
            </Button>
            <Button size="sm" icon={RotateCcw} onClick={() => setHistoryOpen(true)}>
              Attempt history
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <UsersRound className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Authorized</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-ink-900">{pagination.total}</p>
        </div>
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <UserCheck className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Active</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-emerald-600">
            {students.filter((s) => s.isActive).length}
          </p>
        </div>
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <Clock3 className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Subjects</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-brand-600">
            {subjectOptions.length}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-ink-200/80 bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Input
              icon={Search}
              placeholder="Search name, roll number, department…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              wrapperClassName="w-[320px]"
              aria-label="Search authorized students"
            />
            <Select
              label="Status"
              value={isActiveFilter}
              onChange={(event) => setIsActiveFilter(event.target.value)}
              wrapperClassName="w-[140px]"
            >
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
          </div>
          <p className="text-xs text-ink-400">
            Page {pagination.page} of {pagination.pages}
          </p>
        </div>

        {error ? (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
        ) : null}

        {loading ? (
          <SectionLoader label="Loading authorized students…" />
        ) : students.length === 0 ? (
          <EmptyState
            icon={UserRound}
            title={search ? 'No authorized students match your search' : 'No authorized students yet'}
            description={
              search
                ? 'Try a different name or roll number.'
                : 'Upload an Excel/CSV file or add students manually to enable quiz access.'
            }
            action={
              search ? (
                <Button variant="outline" size="sm" onClick={() => setSearchInput('')}>
                  Clear search
                </Button>
              ) : (
                <Button size="sm" icon={Plus} onClick={openCreate}>
                  Add student
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="table-scroll">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-100 bg-ink-50/60 text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="px-5 py-3 font-semibold">Student</th>
                    <th className="px-5 py-3 font-semibold">Roll Number</th>
                    <th className="px-5 py-3 font-semibold">Department</th>
                    <th className="px-5 py-3 font-semibold">Class · Sem · Sec</th>
                    <th className="px-5 py-3 font-semibold">Subject</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Added</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {students.map((student) => (
                    <tr key={student._id} className="transition hover:bg-ink-50/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[10px] font-bold text-brand-700">
                            {student.name.split(' ').slice(0, 2).map((part) => part[0]).join('')}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink-900">{student.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-ink-600">
                        {student.rollNumber}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-600">
                        {student.department || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-600">
                        {student.class} · {student.semester} · {student.section}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-600">
                        {student.subjectName} ({student.subjectCode})
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tone={student.isActive ? 'success' : 'danger'} dot>
                          {student.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-500">{formatDate(student.createdAt)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(student)}
                            className="rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-800"
                            title="Edit student"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleActive(student)}
                            disabled={busyId === student._id}
                            className="rounded-md p-1.5 text-ink-400 transition hover:bg-amber-50 hover:text-amber-600 disabled:opacity-50"
                            title={student.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {student.isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(student)}
                            className="rounded-md p-1.5 text-ink-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Remove authorization"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
          </>
        )}
      </div>

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? 'Edit authorized student' : 'Authorize student'}
        description={
          editing
            ? 'Update student roll number and class details for this quiz.'
            : 'Add a student to the authorized roll number list for this quiz.'
        }
        icon={editing ? Edit3 : Plus}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="authorized-student-form" loading={saving}>
              {editing ? 'Save changes' : 'Authorize student'}
            </Button>
          </>
        }
      >
        <form id="authorized-student-form" onSubmit={saveStudent} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              required
            />
            <Input
              label="Roll number"
              value={form.rollNumber}
              onChange={(event) => update('rollNumber', event.target.value)}
              placeholder="CS21001"
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="University"
              value={form.university}
              onChange={(event) => update('university', event.target.value)}
            />
            <Input
              label="Department"
              value={form.department}
              onChange={(event) => update('department', event.target.value)}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Class"
              value={form.class}
              onChange={(event) => update('class', event.target.value)}
              required
            />
            <Input
              label="Semester"
              value={form.semester}
              onChange={(event) => update('semester', event.target.value)}
              required
            />
            <Input
              label="Section"
              value={form.section}
              onChange={(event) => update('section', event.target.value)}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Subject name"
              value={form.subjectName}
              onChange={(event) => update('subjectName', event.target.value)}
              required
            />
            <Input
              label="Subject code"
              placeholder="DBMS-301"
              value={form.subjectCode}
              onChange={(event) => update('subjectCode', event.target.value)}
              required
            />
          </div>
          <Checkbox
            label="Student is active"
            description="Inactive students cannot use this roll number for quiz access."
            checked={form.isActive}
            onChange={(event) => update('isActive', event.target.checked)}
          />
        </form>
      </Modal>

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload authorized students via Excel/CSV"
        description="Bulk authorize students using an Excel or CSV file."
        icon={Upload}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setUploadOpen(false)} disabled={uploading}>
              Cancel
            </Button>
            <Button type="submit" form="authorized-upload-form" loading={uploading} onClick={uploadFile}>
              Upload file
            </Button>
          </>
        }
      >
        <form id="authorized-upload-form" onSubmit={uploadFile} className="space-y-4">
          <Input
            label="Excel or CSV file"
            type="file"
            id="authorized-student-file"
            accept=".csv,.xlsx,.xls,.txt"
            onChange={handleUploadChange}
            required
          />
          <p className="text-xs text-ink-500 leading-relaxed">
            {csvHelpText}
          </p>
          {uploadResult && (
            <div className="rounded-lg border p-4 text-sm">
              <div className="flex items-center gap-2 mb-2">
                <UserRound className="h-4 w-4 text-brand-600" />
                <span className="font-semibold text-ink-800">Upload result</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] text-ink-400">Authorized</p>
                  <p className="font-semibold text-emerald-600">{uploadResult.created?.length || 0}</p>
                </div>
                <div>
                  <p className="text-[11px] text-ink-400">Errors</p>
                  <p className="font-semibold text-rose-600">{uploadResult.errors?.length || 0}</p>
                </div>
              </div>
              {uploadResult.errors && uploadResult.errors.length > 0 && (
                <div className="mt-3 max-h-40 overflow-y-auto border border-ink-200/50 rounded p-3 text-xs">
                  {uploadResult.errors.map((err, idx) => (
                    <div key={idx} className="flex gap-2 mb-1">
                      <span className="text-rose-500">Row {err.row}</span>
                      <span className="text-ink-600">{err.rollNumber}: {err.error}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </form>
      </Modal>

      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Attempt History"
        description="View all submitted attempts for this quiz and reset individual attempts if needed."
        icon={Clock3}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setHistoryOpen(false)} disabled={historyLoading}>
              Close
            </Button>
          </>
        }
      >
        {historyLoading ? (
          <SectionLoader label="Loading attempt history…" />
        ) : history.length === 0 ? (
          <EmptyState
            icon={Clock3}
            title="No attempts yet"
            description="Student attempts will appear here after they submit the quiz."
            action={
              <Button variant="outline" size="sm" onClick={() => setHistoryOpen(false)}>
                Close
              </Button>
            }
          />
        ) : (
          <div className="space-y-4 max-h-[600px] overflow-y-auto">
            <div className="table-scroll">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-100 bg-ink-50/60 text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="px-5 py-3 font-semibold">Student</th>
                    <th className="px-5 py-3 font-semibold">Roll Number</th>
                    <th className="px-5 py-3 font-semibold">Attempt</th>
                    <th className="px-5 py-3 font-semibold">Score</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Submitted</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {history.map((attempt) => {
                    const passed = attempt.passed;
                    return (
                      <tr key={attempt.id} className="transition hover:bg-ink-50/60">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-ink-900">{attempt.studentName}</p>
                          <p className="mt-0.5 text-xs text-ink-400">
                            {attempt.student?.email || '—'}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold text-ink-600">
                          {attempt.rollNumber}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-ink-500">
                          #{attempt.attemptNumber}
                        </td>
                        <td className="px-5 py-3.5">
                          {attempt.score !== null ? (
                            <span className={`font-semibold text-ink-800 ${
                              passed ? 'text-emerald-600' : 'text-rose-600'
                            }`}>
                              {attempt.score}{attempt.percentage !== null ? ` (${attempt.percentage}%)` : ''}
                            </span>
                          ) : (
                            <span className="text-ink-400">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge
                            tone={
                              attempt.status === 'submitted'
                                ? 'success'
                                : attempt.status === 'auto-submitted'
                                  ? 'danger'
                                  : 'warning'
                            }
                            dot
                          >
                            {attempt.status}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-ink-500">
                          {formatDate(attempt.submittedAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => resetAttempt(attempt)}
                            disabled={busyId === attempt.id}
                          >
                            Reset attempt
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove authorized student?"
        description="This roll number will no longer grant access to this quiz."
        icon={Trash2}
        iconTone="rose"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>
              Remove student
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-600">
          You are about to remove{' '}
          <span className="font-semibold text-ink-900">{deleteTarget?.name}</span>
          ({deleteTarget?.rollNumber}) from the authorized list for this quiz.
        </p>
      </Modal>
    </div>
  );
}
