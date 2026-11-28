import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserRound,
  UserX,
  UsersRound
} from 'lucide-react';
import { userApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Checkbox, Input } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import { SectionLoader } from '../../components/ui/Spinner.jsx';
import { formatDate } from '../../utils/format.js';

const blankForm = {
  name: '',
  email: '',
  password: '',
  studentId: '',
  department: '',
  isActive: true
};

export default function AdminStudents() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await userApi.list({ role: 'student', search, page, limit: 20 });
      setUsers(response.data.data.users || []);
      setPagination(response.data.data.pagination);
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Unable to load student accounts.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [search, page, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(blankForm);
    setEditorOpen(true);
  };

  const openEdit = (user) => {
    setEditing(user);
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      studentId: user.studentId || '',
      department: user.department || '',
      isActive: user.isActive
    });
    setEditorOpen(true);
  };

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const saveUser = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          studentId: form.studentId.trim() || null,
          department: form.department.trim() || null,
          isActive: form.isActive
        };
        if (form.password) payload.password = form.password;
        await userApi.update(editing.id, payload);
        toast.success('Student account updated.', { title: 'Account saved' });
      } else {
        if (form.password.length < 6) {
          toast.error('A password of at least 6 characters is required.');
          setSaving(false);
          return;
        }
        await userApi.create({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          studentId: form.studentId.trim() || undefined,
          department: form.department.trim() || undefined,
          isActive: form.isActive
        });
        toast.success('Student account created.', { title: 'Account created' });
      }
      setEditorOpen(false);
      await load();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to save this student account.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (user) => {
    setBusyId(user.id);
    try {
      await userApi.update(user.id, { isActive: !user.isActive });
      setUsers((current) =>
        current.map((item) => (item.id === user.id ? { ...item, isActive: !item.isActive } : item))
      );
      toast.success(user.isActive ? 'Student account deactivated.' : 'Student account activated.', {
        title: 'Status updated'
      });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to update account status.'));
    } finally {
      setBusyId(null);
    }
  };

  const openReset = (user) => {
    setResetTarget(user);
    setNewPassword('');
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    setResetting(true);
    try {
      await userApi.resetPassword(resetTarget.id, { newPassword });
      toast.success(`Password reset for ${resetTarget.name}.`, { title: 'Password updated' });
      setResetTarget(null);
      setNewPassword('');
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to reset this password.'));
    } finally {
      setResetting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await userApi.remove(deleteTarget.id);
      toast.success('Student account and related quiz records deleted.', { title: 'Account deleted' });
      setDeleteTarget(null);
      await load();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to delete this account.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Student accounts"
        subtitle="Create accounts, manage access, reset passwords, and monitor attempt activity."
        actions={
          <>
            <Button variant="outline" size="sm" icon={RefreshCw} onClick={load}>
              Refresh
            </Button>
            <Button size="sm" icon={Plus} onClick={openCreate}>
              Add student
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <UsersRound className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total students</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-ink-900">{pagination.total}</p>
        </div>
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <UserCheck className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Active on this page</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-emerald-600">
            {users.filter((user) => user.isActive).length}
          </p>
        </div>
        <div className="rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-ink-400">
            <CheckCircle2 className="h-4 w-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Attempts on this page</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold text-brand-600">
            {users.reduce((sum, user) => sum + (user.attemptsCount || 0), 0)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-ink-200/80 bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <Input
            icon={Search}
            placeholder="Search name, email, student ID, or department…"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            wrapperClassName="sm:max-w-md"
            aria-label="Search students"
          />
          <p className="text-xs text-ink-400">
            Page {pagination.page} of {pagination.pages}
          </p>
        </div>

        {error ? (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
        ) : null}

        {loading ? (
          <SectionLoader label="Loading students…" />
        ) : users.length === 0 ? (
          <EmptyState
            icon={UserRound}
            title={search ? 'No students match your search' : 'No student accounts yet'}
            description={
              search
                ? 'Try a different name, email, or student ID.'
                : 'Create student accounts manually or let students register from the login page.'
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
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-100 bg-ink-50/60 text-[11px] uppercase tracking-wider text-ink-400">
                    <th className="px-5 py-3 font-semibold">Student</th>
                    <th className="px-5 py-3 font-semibold">Student ID</th>
                    <th className="px-5 py-3 font-semibold">Department</th>
                    <th className="px-5 py-3 font-semibold">Attempts</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Created</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {users.map((user) => (
                    <tr key={user.id} className="transition hover:bg-ink-50/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[10px] font-bold text-brand-700">
                            {user.name
                              .split(' ')
                              .slice(0, 2)
                              .map((part) => part[0])
                              .join('')}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink-900">{user.name}</p>
                            <p className="truncate text-xs text-ink-400">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-600">{user.studentId || '—'}</td>
                      <td className="px-5 py-3.5 text-xs text-ink-600">{user.department || '—'}</td>
                      <td className="px-5 py-3.5">
                        <Badge tone={user.attemptsCount > 0 ? 'info' : 'neutral'}>
                          {user.attemptsCount || 0}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tone={user.isActive ? 'success' : 'danger'} dot>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-500">{formatDate(user.createdAt)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(user)}
                            className="rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-800"
                            title="Edit student"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openReset(user)}
                            className="rounded-md p-1.5 text-ink-400 transition hover:bg-violet-50 hover:text-violet-600"
                            title="Reset password"
                          >
                            <KeyRound className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleActive(user)}
                            disabled={busyId === user.id}
                            className="rounded-md p-1.5 text-ink-400 transition hover:bg-amber-50 hover:text-amber-600 disabled:opacity-50"
                            title={user.isActive ? 'Deactivate account' : 'Activate account'}
                          >
                            {user.isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(user)}
                            className="rounded-md p-1.5 text-ink-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Delete student"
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
        title={editing ? 'Edit student account' : 'Add student account'}
        description={editing ? 'Update account details and access status.' : 'Create a student login for the portal.'}
        icon={editing ? Edit3 : Plus}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="student-form" loading={saving}>
              {editing ? 'Save changes' : 'Create account'}
            </Button>
          </>
        }
      >
        <form id="student-form" onSubmit={saveUser} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              required
            />
            <Input
              label="Email address"
              type="email"
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Student ID"
              value={form.studentId}
              onChange={(event) => update('studentId', event.target.value)}
              placeholder="STU-2026-001"
            />
            <Input
              label="Department"
              value={form.department}
              onChange={(event) => update('department', event.target.value)}
              placeholder="Computer Science"
            />
          </div>
          <Input
            label={editing ? 'New password (optional)' : 'Temporary password'}
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(event) => update('password', event.target.value)}
            hint={editing ? 'Leave blank to keep the current password.' : 'At least 6 characters.'}
            required={!editing}
          />
          <Checkbox
            label="Account is active"
            description="Inactive students cannot sign in or start assessments."
            checked={form.isActive}
            onChange={(event) => update('isActive', event.target.checked)}
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Reset student password"
        description={resetTarget ? `Set a new password for ${resetTarget.name}.` : ''}
        icon={KeyRound}
        iconTone="amber"
        footer={
          <>
            <Button variant="outline" onClick={() => setResetTarget(null)} disabled={resetting}>
              Cancel
            </Button>
            <Button type="submit" form="reset-form" loading={resetting}>
              Reset password
            </Button>
          </>
        }
      >
        <form id="reset-form" onSubmit={resetPassword} className="space-y-4">
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            hint="At least 6 characters. Share the new password securely."
            required
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete student account?"
        description="This action cannot be undone."
        icon={Trash2}
        iconTone="rose"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>
              Delete account
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-600">
          You are about to permanently delete{' '}
          <span className="font-semibold text-ink-900">{deleteTarget?.name}</span>. Their attempts,
          results, and violation records will also be removed.
        </p>
      </Modal>
    </div>
  );
}
