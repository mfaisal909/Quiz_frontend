import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  AtSign,
  BookOpenCheck,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  Lock,
  UserRound
} from 'lucide-react';
import AuthLayout from '../../components/AuthLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getErrorMessage } from '../../api/client.js';

const initialForm = {
  role: 'student',
  name: '',
  email: '',
  studentId: '',
  rollNumber: '',
  university: '',
  department: '',
  class: '',
  semester: '',
  section: '',
  subjectName: '',
  subjectCode: '',
  teacherName: '',
  password: '',
  confirmPassword: ''
};

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.role === 'teacher') {
      if (!form.subjectName.trim()) {
        setError('Subject name is required for teacher accounts.');
        return;
      }
      if (!/^[A-Za-z]{2,12}-\d{2,4}$/.test(form.subjectCode.trim())) {
        setError('Subject code must look like DBMS-301.');
        return;
      }
    }

    setLoading(true);
    try {
      const user = await register({
        role: form.role,
        name: form.name.trim(),
        email: form.email.trim(),
        ...(form.role === 'student'
          ? {
              studentId: form.studentId.trim() || undefined,
              rollNumber: form.rollNumber.trim() || form.studentId.trim() || undefined
            }
          : {
              subjectName: form.subjectName.trim(),
              subjectCode: form.subjectCode.trim().toUpperCase()
            }),
        university: form.university.trim() || undefined,
        department: form.department.trim() || undefined,
        class: form.class.trim() || undefined,
        semester: form.semester.trim() || undefined,
        section: form.section.trim() || undefined,
        teacherName: form.role === 'student' ? form.teacherName.trim() || undefined : undefined,
        password: form.password
      });
      toast.success(
        form.role === 'teacher'
          ? `Your teacher account is ready, ${user.name.split(' ')[0]}.`
          : `Your student account is ready, ${user.name.split(' ')[0]}.`,
        { title: 'Registration complete' }
      );
      navigate(form.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard', {
        replace: true
      });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to create your account.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
          {form.role === 'teacher' ? 'Teacher registration' : 'Student registration'}
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink-900">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          {form.role === 'teacher'
            ? 'Register your subject details to manage assessments and results.'
            : 'Register with your university details to begin taking assessments.'}
        </p>
      </div>

      {error ? (
        <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-ink-100 p-1">
        {[
          { value: 'student', label: 'Student', icon: UserRound },
          { value: 'teacher', label: 'Teacher', icon: GraduationCap }
        ].map((option) => {
          const active = form.role === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setForm((current) => ({ ...current, role: option.value }));
                setError('');
              }}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-white text-brand-700 shadow-sm'
                  : 'text-ink-500 hover:text-ink-800'
              }`}
            >
              <option.icon className="h-4 w-4" />
              {option.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Full name"
          name="name"
          icon={UserRound}
          autoComplete="name"
          placeholder="Alex Johnson"
          value={form.name}
          onChange={updateField}
          required
        />
        <Input
          label="Email address"
          name="email"
          type="email"
          icon={AtSign}
          autoComplete="email"
          placeholder="you@university.edu"
          value={form.email}
          onChange={updateField}
          required
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {form.role === 'student' ? (
            <>
              <Input
                label="Student ID"
                name="studentId"
                icon={IdCard}
                placeholder="STU-2026-001"
                value={form.studentId}
                onChange={updateField}
              />
              <Input
                label="Roll number"
                name="rollNumber"
                icon={IdCard}
                placeholder="Defaults to student ID"
                value={form.rollNumber}
                onChange={updateField}
              />
            </>
          ) : (
            <>
              <Input
                label="Subject name"
                name="subjectName"
                icon={BookOpenCheck}
                placeholder="Database Systems"
                value={form.subjectName}
                onChange={updateField}
                required
              />
              <Input
                label="Subject code"
                name="subjectCode"
                icon={BookOpenCheck}
                placeholder="DBMS-301"
                value={form.subjectCode}
                onChange={updateField}
                required
              />
            </>
          )}
          <Input
            label="University"
            name="university"
            icon={Building2}
            placeholder="University of Sahiwal"
            value={form.university}
            onChange={updateField}
          />
          <Input
            label="Department"
            name="department"
            icon={Building2}
            placeholder="Software Engineering"
            value={form.department}
            onChange={updateField}
          />
          <Input
            label="Class"
            name="class"
            icon={GraduationCap}
            placeholder="B.Tech CSE"
            value={form.class}
            onChange={updateField}
          />
          <Input
            label="Semester"
            name="semester"
            icon={BookOpenCheck}
            placeholder="4"
            value={form.semester}
            onChange={updateField}
          />
          <Input
            label="Section"
            name="section"
            icon={IdCard}
            placeholder="A"
            value={form.section}
            onChange={updateField}
          />
        </div>
        {form.role === 'student' ? (
          <Input
            label="Teacher name"
            name="teacherName"
            icon={UserRound}
            placeholder="Dr. Sarah Mitchell"
            value={form.teacherName}
            onChange={updateField}
          />
        ) : null}
        <div>
          <div className="relative">
            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              icon={Lock}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={form.password}
              onChange={updateField}
              required
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              className="absolute bottom-2.5 right-2.5 rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <Input
          label="Confirm password"
          name="confirmPassword"
          type={showPassword ? 'text' : 'password'}
          icon={Lock}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={form.confirmPassword}
          onChange={updateField}
          required
        />

        <Button type="submit" loading={loading} className="w-full" size="lg" iconRight={ArrowRight}>
          {loading ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-ink-500">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Sign in instead
        </Link>
      </p>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-ink-400">
        Student and teacher accounts can be created here. Administrator accounts remain managed
        separately by the university.
      </p>
    </AuthLayout>
  );
}
