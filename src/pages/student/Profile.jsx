import { useEffect, useState } from 'react';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  IdCard,
  KeyRound,
  Mail,
  Save,
  ShieldCheck,
  UserRound
} from 'lucide-react';
import { authApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { formatDate, initials, isTeacherRole } from '../../utils/format.js';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({
    name: '',
    university: '',
    department: '',
    class: '',
    semester: '',
    section: '',
    subjectName: '',
    teacherName: '',
    studentId: '',
    rollNumber: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setProfile({
      name: user?.name || '',
      university: user?.university || '',
      department: user?.department || '',
      class: user?.class || '',
      semester: user?.semester || '',
      section: user?.section || '',
      subjectName: user?.subjectName || '',
      teacherName: user?.teacherName || '',
      studentId: user?.studentId || '',
      rollNumber: user?.rollNumber || ''
    });
  }, [user]);

  const handleProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await authApi.updateProfile({
        name: profile.name.trim(),
        university: profile.university.trim() || undefined,
        department: profile.department.trim() || undefined,
        ...(user.role === 'student'
          ? {
              class: profile.class.trim() || undefined,
              semester: profile.semester.trim() || undefined,
              section: profile.section.trim() || undefined,
              subjectName: profile.subjectName.trim() || undefined,
              teacherName: profile.teacherName.trim() || undefined,
              studentId: profile.studentId.trim() || undefined,
              rollNumber: profile.rollNumber.trim() || undefined
            }
          : {})
      });
      await refreshUser();
      toast.success('Your profile details have been updated.', { title: 'Profile saved' });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to update your profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (event) => {
    event.preventDefault();
    if (password.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (password.newPassword !== password.confirm) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await authApi.changePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword
      });
      setPassword({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Your password has been changed.', { title: 'Password updated' });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to change your password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Profile & security"
        subtitle="Manage your personal details and account password."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardBody className="flex flex-col items-center text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-800 font-display text-2xl font-extrabold text-white shadow-soft">
              {initials(user?.name)}
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-ink-900">{user?.name}</h2>
            <p className="text-sm text-ink-500">{user?.email}</p>
            <Badge tone={isTeacherRole(user?.role) ? 'purple' : 'info'} className="mt-2 capitalize">
              {user?.role}
            </Badge>

            <div className="mt-5 w-full space-y-2.5 border-t border-ink-100 pt-4 text-left text-sm">
              <div className="flex items-center gap-2.5 text-ink-600">
                <Mail className="h-4 w-4 text-ink-400" />
                <span className="truncate">{user?.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-ink-600">
                <Building2 className="h-4 w-4 text-ink-400" />
                <span>{user?.department || 'No department set'}</span>
              </div>
              {user?.rollNumber || user?.studentId ? (
                <div className="flex items-center gap-2.5 text-ink-600">
                  <IdCard className="h-4 w-4 text-ink-400" />
                  <span>{user.rollNumber || user.studentId}</span>
                </div>
              ) : null}
              <div className="flex items-center gap-2.5 text-ink-600">
                <CalendarDays className="h-4 w-4 text-ink-400" />
                <span>Joined {formatDate(user?.createdAt)}</span>
              </div>
            </div>

            <div className="mt-4 flex w-full items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-left">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p className="text-[11px] leading-relaxed text-emerald-800">
                Your password is stored using bcrypt hashing. Session access is protected with JWT
                authentication.
              </p>
            </div>
          </CardBody>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader
              title="Personal information"
              description="Keep your contact and academic details up to date."
            />
            <CardBody>
              <form onSubmit={handleProfile} className="space-y-4">
                <Input
                  label="Full name"
                  icon={UserRound}
                  value={profile.name}
                  onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                  required
                />
                <Input
                  label="Email address"
                  icon={Mail}
                  value={user?.email || ''}
                  disabled
                  hint="Email addresses are managed by your teacher."
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="University"
                    icon={Building2}
                    value={profile.university}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, university: event.target.value }))
                    }
                    placeholder="University of Sahiwal"
                  />
                  <Input
                    label="Department"
                    icon={Building2}
                    value={profile.department}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, department: event.target.value }))
                    }
                    placeholder="Software Engineering"
                  />
                  {user?.role === 'student' ? (
                    <Input
                      label="Class"
                      icon={Building2}
                      value={profile.class}
                      onChange={(event) =>
                        setProfile((current) => ({ ...current, class: event.target.value }))
                      }
                      placeholder="3rd year"
                    />
                  ) : null}
                  {user?.role === 'student' ? (
                    <Input
                      label="Semester"
                      icon={Building2}
                      value={profile.semester}
                      onChange={(event) =>
                        setProfile((current) => ({ ...current, semester: event.target.value }))
                      }
                      placeholder="5th"
                    />
                  ) : null}
                  {user?.role === 'student' ? (
                    <Input
                      label="Section"
                      icon={Building2}
                      value={profile.section}
                      onChange={(event) =>
                        setProfile((current) => ({ ...current, section: event.target.value }))
                      }
                      placeholder="E1"
                    />
                  ) : null}
                  {user?.role === 'student' ? (
                    <Input
                      label="Subject name"
                      icon={Building2}
                      value={profile.subjectName}
                      onChange={(event) =>
                        setProfile((current) => ({ ...current, subjectName: event.target.value }))
                      }
                      placeholder="Database System"
                    />
                  ) : null}
                  {user?.role === 'student' ? (
                    <Input
                      label="Teacher name"
                      icon={Building2}
                      value={profile.teacherName}
                      onChange={(event) =>
                        setProfile((current) => ({ ...current, teacherName: event.target.value }))
                      }
                      placeholder="Dr. Sarah Mitchell"
                    />
                  ) : null}
                  {user?.role === 'student' ? (
                    <Input
                      label="Student ID"
                      icon={IdCard}
                      value={profile.studentId}
                      onChange={(event) =>
                        setProfile((current) => ({ ...current, studentId: event.target.value }))
                      }
                      placeholder="STU-2026-001"
                    />
                  ) : null}
                  {user?.role === 'student' ? (
                    <Input
                      label="Roll number"
                      icon={IdCard}
                      value={profile.rollNumber}
                      onChange={(event) =>
                        setProfile((current) => ({ ...current, rollNumber: event.target.value }))
                      }
                      placeholder="STU-2026-001"
                      hint="Used on examination information forms."
                    />
                  ) : null}
                </div>
                <div className="flex justify-end">
                  <Button type="submit" icon={Save} loading={savingProfile}>
                    Save changes
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Change password"
              description="Use a strong password that you do not reuse elsewhere."
            />
            <CardBody>
              <form onSubmit={handlePassword} className="space-y-4">
                <Input
                  label="Current password"
                  type="password"
                  icon={KeyRound}
                  autoComplete="current-password"
                  value={password.currentPassword}
                  onChange={(event) =>
                    setPassword((current) => ({ ...current, currentPassword: event.target.value }))
                  }
                  required
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="New password"
                    type="password"
                    icon={KeyRound}
                    autoComplete="new-password"
                    value={password.newPassword}
                    onChange={(event) =>
                      setPassword((current) => ({ ...current, newPassword: event.target.value }))
                    }
                    hint="At least 6 characters."
                    required
                  />
                  <Input
                    label="Confirm new password"
                    type="password"
                    icon={CheckCircle2}
                    autoComplete="new-password"
                    value={password.confirm}
                    onChange={(event) =>
                      setPassword((current) => ({ ...current, confirm: event.target.value }))
                    }
                    required
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="secondary" icon={ShieldCheck} loading={savingPassword}>
                    Update password
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
