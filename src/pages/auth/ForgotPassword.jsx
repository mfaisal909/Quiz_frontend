import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, AtSign, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import AuthLayout from '../../components/AuthLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { authApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const stepTitles = {
  email: 'Forgot your password?',
  otp: 'Verify your email',
  password: 'Choose a new password'
};

const stepDescriptions = {
  email: 'Enter your registered student email address and we will send you a verification code.',
  otp: 'Enter the 6-digit code sent to your email. The code expires after 5 minutes.',
  password: 'Use at least 6 characters and make sure both password fields match.'
};

export default function ForgotPassword() {
  const { logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState({ newPassword: '', confirmPassword: '' });
  const [resetToken, setResetToken] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const cooldownActive = cooldown > 0;
  useEffect(() => {
    if (!cooldownActive) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownActive]);

  const updatePassword = (event) => {
    setPassword((current) => ({ ...current, [event.target.name]: event.target.value }));
    if (error) setError('');
  };

  const handleEmailSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await authApi.forgotPassword({ email: email.trim() });
      setCooldown(Number(response.data?.data?.resendAvailableIn) || 60);
      setStep('otp');
      toast.success('Verification code sent.', { title: 'Check your email' });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to send verification code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldownActive) return;
    setError('');
    setLoading(true);
    try {
      const response = await authApi.resendOtp({ email: email.trim() });
      setCooldown(Number(response.data?.data?.resendAvailableIn) || 60);
      setOtp('');
      toast.info('A new code has been sent if the account exists.', { title: 'Code resent' });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to resend verification code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.verifyOtp({ email: email.trim(), otp });
      setResetToken(response.data?.data?.resetToken || '');
      setStep('password');
      toast.success('Verification code confirmed.', { title: 'Verified' });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to verify the code.'));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!resetToken) {
      setError('Your verification session is missing. Start the reset process again.');
      return;
    }
    if (password.newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password.newPassword !== password.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword({ token: resetToken, newPassword: password.newPassword });
      logout({ silent: true });
      toast.success('Your password has been reset. Sign in with your new password.', {
        title: 'Password updated'
      });
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to reset password.'));
    } finally {
      setLoading(false);
    }
  };

  const backToEmail = () => {
    setStep('email');
    setOtp('');
    setPassword({ newPassword: '', confirmPassword: '' });
    setResetToken('');
    setError('');
  };

  return (
    <AuthLayout>
      <div className="mb-6 flex items-center gap-2">
        {['Email', 'Code', 'Password'].map((label, index) => {
          const activeIndex = ['email', 'otp', 'password'].indexOf(step);
          return (
            <div key={label} className="flex flex-1 items-center gap-2">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  index <= activeIndex ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-500'
                }`}
              >
                {index + 1}
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  index <= activeIndex ? 'text-brand-700' : 'text-ink-400'
                }`}
              >
                {label}
              </span>
              {index < 2 ? <span className="ml-1 h-px flex-1 bg-ink-200" /> : null}
            </div>
          );
        })}
      </div>

      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
          Account recovery
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink-900">
          {stepTitles[step]}
        </h1>
        <p className="mt-2 text-sm text-ink-500">{stepDescriptions[step]}</p>
      </div>

      {error ? (
        <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      ) : null}

      {step === 'email' ? (
        <form onSubmit={handleEmailSubmit} className="space-y-4" noValidate>
          <Input
            label="Email address"
            name="email"
            type="email"
            icon={AtSign}
            autoComplete="email"
            placeholder="you@university.edu"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError('');
            }}
            required
          />
          <Button type="submit" loading={loading} className="w-full" size="lg" iconRight={ArrowRight}>
            {loading ? 'Sending…' : 'Send verification code'}
          </Button>
        </form>
      ) : null}

      {step === 'otp' ? (
        <form onSubmit={handleOtpSubmit} className="space-y-4" noValidate>
          <div className="rounded-lg border border-ink-200 bg-white px-4 py-3 text-xs text-ink-500">
            Code sent to <span className="font-semibold text-ink-700">{email}</span>
          </div>
          <Input
            label="Verification code"
            name="otp"
            type="text"
            icon={ShieldCheck}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            placeholder="123456"
            maxLength={6}
            value={otp}
            onChange={(event) => {
              setOtp(event.target.value.replace(/\D/g, '').slice(0, 6));
              if (error) setError('');
            }}
            required
          />
          <Button type="submit" loading={loading} className="w-full" size="lg" iconRight={ArrowRight}>
            {loading ? 'Verifying…' : 'Verify code'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleResend}
            disabled={cooldownActive || loading}
            className="w-full"
          >
            {cooldownActive ? `Resend code in ${cooldown}s` : 'Resend code'}
          </Button>
          <button
            type="button"
            onClick={backToEmail}
            className="w-full text-center text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            Use a different email
          </button>
        </form>
      ) : null}

      {step === 'password' ? (
        <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
          <div>
            <div className="relative">
              <Input
                label="New password"
                name="newPassword"
                type={showPassword ? 'text' : 'password'}
                icon={Lock}
                autoComplete="new-password"
                placeholder="Enter a new password"
                value={password.newPassword}
                onChange={updatePassword}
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
            label="Confirm new password"
            name="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            icon={Lock}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={password.confirmPassword}
            onChange={updatePassword}
            required
          />
          <Button type="submit" loading={loading} className="w-full" size="lg" iconRight={ArrowRight}>
            {loading ? 'Resetting…' : 'Reset password'}
          </Button>
          <button
            type="button"
            onClick={backToEmail}
            className="w-full text-center text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            Start over
          </button>
        </form>
      ) : null}

      <p className="mt-5 text-center text-sm text-ink-500">
        Remembered your password?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
      {step !== 'email' ? (
        <Link
          to="/login"
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-ink-400 hover:text-ink-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
      ) : null}
    </AuthLayout>
  );
}
