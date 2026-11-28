import { useEffect, useState } from 'react';
import { BookOpenCheck, Building2, Save } from 'lucide-react';
import { authApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Input.jsx';

const SUBJECT_CODE_PATTERN = /^[A-Za-z]{2,12}-\d{2,4}$/;

export default function SubjectManagement() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ subjectName: '', subjectCode: '', department: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      subjectName: user?.subjectName || '',
      subjectCode: user?.subjectCode || '',
      department: user?.department || ''
    });
  }, [user]);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    const subjectName = form.subjectName.trim();
    const subjectCode = form.subjectCode.trim().toUpperCase();

    if (!subjectName) {
      toast.error('Subject name is required.');
      return;
    }
    if (!SUBJECT_CODE_PATTERN.test(subjectCode)) {
      toast.error('Subject code must look like DBMS-301.');
      return;
    }

    setSaving(true);
    try {
      await authApi.updateProfile({
        subjectName,
        subjectCode,
        department: form.department.trim()
      });
      await refreshUser();
      toast.success('Your subject details have been updated.', { title: 'Subject saved' });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to update your subject details.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="Subject management"
        subtitle="Your subject name and code are attached to every quiz, examination form, and result."
        actions={
          <Badge tone={user?.subjectCode ? 'success' : 'warning'} dot>
            {user?.subjectCode ? 'Configured' : 'Not configured'}
          </Badge>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Subject details"
            description="Students must enter matching subject details before starting your quizzes."
          />
          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Subject name"
                icon={BookOpenCheck}
                placeholder="Database Systems"
                value={form.subjectName}
                onChange={(event) => update('subjectName', event.target.value)}
                required
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Subject code"
                  icon={BookOpenCheck}
                  placeholder="DBMS-301"
                  value={form.subjectCode}
                  onChange={(event) => update('subjectCode', event.target.value)}
                  hint="Format: letters, a hyphen, then 2-4 digits."
                  required
                />
                <Input
                  label="Department"
                  icon={Building2}
                  placeholder="Computer Science"
                  value={form.department}
                  onChange={(event) => update('department', event.target.value)}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" icon={Save} loading={saving}>
                  Save subject
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Current subject" />
          <CardBody className="space-y-4">
            <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-600">
                Subject
              </p>
              <p className="mt-1 font-display text-lg font-bold text-ink-900">
                {user?.subjectName || 'Not configured'}
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-brand-700">
                {user?.subjectCode || '—'}
              </p>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-ink-600">
              <Building2 className="h-4 w-4 text-ink-400" />
              <span>{user?.department || 'No department set'}</span>
            </div>
            <p className="rounded-lg bg-ink-50 px-3 py-2.5 text-[11px] leading-relaxed text-ink-500">
              Changing your subject does not rewrite existing quizzes or results. New quizzes use the
              updated details automatically.
            </p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
