import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, AtSign, Eye, EyeOff, Lock } from 'lucide-react';
import AuthLayout from '../../components/AuthLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getErrorMessage } from '../../api/client.js';
import { getHomePath } from '../../utils/format.js';

const demoAccounts = [
  { role: 'Teacher', email: 'teacher@university.edu', password: 'Teacher@12345' },
  { role: 'Student', email: 'student@university.edu', password: 'Student@12345' }
];

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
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
    setLoading(true);
    try {
      const user = await login({ email: form.email.trim(), password: form.password });
      toast.success(`Welcome back, ${user.name.split(' ')[0]}.`, { title: 'Signed in' });
      navigate(getHomePath(user), { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to sign in.'));
    } finally {
      setLoading(false);
    }
  };

  const useDemo = (account) => {
    setForm({ email: account.email, password: account.password });
    setError('');
  };

  return (
    <AuthLayout>
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
          Welcome back
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink-900">
          Sign in to SmartQuiz
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Access your quizzes, results, and examination workspace.
        </p>
      </div>

      {error ? (
        <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
        <div>
          <div className="relative">
            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              icon={Lock}
              autoComplete="current-password"
              placeholder="Enter your password"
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
          <div className="mt-2 flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-brand-600 transition hover:text-brand-700"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" loading={loading} className="w-full" size="lg" iconRight={ArrowRight}>
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-ink-500">
        New student?{' '}
        <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
          Create an account
        </Link>
      </p>

      <div className="mt-8 rounded-xl border border-ink-200 bg-white p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Seeded demo accounts</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {demoAccounts.map((account) => (
            <button
              key={account.role}
              type="button"
              onClick={() => useDemo(account)}
              className="rounded-lg border border-ink-200 px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50/50"
            >
              <span className="block text-xs font-bold text-ink-800">{account.role}</span>
              <span className="mt-0.5 block truncate text-[11px] text-ink-500">{account.email}</span>
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-[11px] leading-relaxed text-ink-400">
          Run <code className="rounded bg-ink-100 px-1 py-0.5 font-mono text-[10px]">npm run seed</code>{' '}
          in the backend to create these accounts.
        </p>
      </div>
    </AuthLayout>
  );
}
