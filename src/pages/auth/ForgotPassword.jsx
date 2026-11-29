import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck
} from 'lucide-react';
import AuthLayout from '../../components/AuthLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { authApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';

const STORAGE_KEY = 'smartquiz_password_reset';
const OTP_TTL_MS = 5 * 60 * 1000;
const RESET_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const GENERIC_NOTICE =
  'If an active student account exists for that email, we have sent a one-time code.';

function formatTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

function readSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

export default function ForgotPassword() {
  const navigate = useNavigate();
  const toast = useToast();
  const redirectTimer = useRef(null);
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [requestToken, setRequestToken] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState(0);
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const [resetExpiresAt, setResetExpiresAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const session = readSession();
    const timestamp = Date.now();
    const hasOtpSession = Boolean(
      session?.requestToken && session?.otpExpiresAt > timestamp
    );
    const hasResetSession = Boolean(
      session?.resetToken && session?.resetExpiresAt > timestamp
    );

    if (!hasOtpSession && !hasResetSession) {
      sessionStorage.removeItem(STORAGE_KEY);
      return;
    }

    setEmail(session.email || '');
    setRequestToken(session.requestToken || '');
    if (hasResetSession) {
      setResetToken(session.resetToken);
      setResetExpiresAt(session.resetExpiresAt);
      setStep('password');
      return;
    }
    setOtpExpiresAt(session.otpExpiresAt);
    setResendAvailableAt(session.resendAvailableAt || 0);
    setStep('otp');
  }, []);

  useEffect(() => () => {
    if (redirectTimer.current) clearTimeout(redirectTimer.current);
  }, []);

  const otpSecondsLeft = Math.max(0, Math.ceil((otpExpiresAt - now) / 1000));
  const resendSecondsLeft = Math.max(0, Math.ceil((resendAvailableAt - now) / 1000));
  const resetSecondsLeft = Math.max(0, Math.ceil((resetExpiresAt - now) / 1000));

  const persistSession = (values) => {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        email,
        requestToken,
        resetToken,
        otpExpiresAt,
        resendAvailableAt,
        resetExpiresAt,
        ...values
      })
    );
  };

  const updateField = (setter) => (event) => {
    setter(event.target.value);
    if (error) setError('');
  };

  const handleOtpChange = (event) => {
    setOtp(event.target.value.replace(/\D/g, '').slice(0, 6));
    if (error) setError('');
  };

  const handleRequest = async (event) => {
    event.preventDefault();
    setError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError('Enter your email address.');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.requestPasswordReset({ email: normalizedEmail });
      const token = response.data?.data?.requestToken;
      if (!token) throw new Error('Unable to start password reset.');

      const nextOtpExpiresAt = Date.now() + OTP_TTL_MS;
      const nextResendAt = Date.now() + RESEND_COOLDOWN_MS;
      setEmail(normalizedEmail);
      setRequestToken(token);
      setOtp('');
      setOtpExpiresAt(nextOtpExpiresAt);
      setResendAvailableAt(nextResendAt);
      setStep('otp');
      setNotice(response.data?.message || GENERIC_NOTICE);
      persistSession({
        email: normalizedEmail,
        requestToken: token,
        otpExpiresAt: nextOtpExpiresAt,
        resendAvailableAt: nextResendAt
      });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to start password reset.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendSecondsLeft > 0) return;
    setError('');
    setLoading(true);
    try {
      const response = await authApi.resendPasswordResetOtp({ requestToken });
      const nextOtpExpiresAt = Date.now() + OTP_TTL_MS;
      const nextResendAt = Date.now() + RESEND_COOLDOWN_MS;
      setOtp('');
      setOtpExpiresAt(nextOtpExpiresAt);
      setResendAvailableAt(nextResendAt);
      setNotice(response.data?.message || 'A new one-time code has been sent.');
      persistSession({ otpExpiresAt: nextOtpExpiresAt, resendAvailableAt: nextResendAt });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to resend the code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setError('');
    if (otp.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    if (otpSecondsLeft === 0) {
      setError('This code has expired. Request a new one.');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.verifyPasswordResetOtp({ requestToken, otp });
      const token = response.data?.data?.resetToken;
      if (!token) throw new Error('Unable to verify the code.');

      const nextResetExpiresAt = Date.now() + RESET_TTL_MS;
      setResetToken(token);
      setResetExpiresAt(nextResetExpiresAt);
      setOtp('');
      setNotice('');
      setStep('password');
      persistSession({ resetToken: token, resetExpiresAt: nextResetExpiresAt });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to verify the code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (resetSecondsLeft === 0) {
      setError('This reset session has expired. Please request a new code.');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.resetPassword({
        resetToken,
        password,
        confirmPassword
      });
      sessionStorage.removeItem(STORAGE_KEY);
      setPassword('');
      setConfirmPassword('');
      setStep('success');
      toast.success('Please sign in with your new password.', { title: 'Password updated' });
      redirectTimer.current = setTimeout(() => navigate('/login', { replace: true }), 2500);
      return response;
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to reset your password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleStartOver = () => {
    if (redirectTimer.current) clearTimeout(redirectTimer.current);
    sessionStorage.removeItem(STORAGE_KEY);
    setStep('email');
    setEmail('');
    setRequestToken('');
    setResetToken('');
    setOtp('');
    setPassword('');
    setConfirmPassword('');
    setOtpExpiresAt(0);
    setResendAvailableAt(0);
    setResetExpiresAt(0);
    setNotice('');
    setError('');
  };

  const goToLogin = () => {
    if (redirectTimer.current) clearTimeout(redirectTimer.current);
    navigate('/login', { replace: true });
  };

  const content = {
    email: {
      eyebrow: 'Account recovery',
      title: 'Forgot your password?',
      subtitle: 'Enter your registered student email and we will send you a one-time code.'
    },
    otp: {
      eyebrow: 'Step 2 of 3',
      title: 'Check your email',
      subtitle: `Enter the 6-digit code sent to ${email || 'your email address'}.`
    },
    password: {
      eyebrow: 'Step 3 of 3',
      title: 'Choose a new password',
      subtitle: 'Create a new password for your student account.'
    },
    success: {
      eyebrow: 'All done',
      title: 'Password reset complete',
      subtitle: 'Your password has been updated successfully.'
    }
  }[step];

  return (
    <AuthLayout>
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
          {content.eyebrow}
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink-900">
          {content.title}
        </h1>
        <p className="mt-2 text-sm text-ink-500">{content.subtitle}</p>
      </div>

      {notice ? (
        <div className="mb-5 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-700">
          {notice}
        </div>
      ) : null}

      {error ? (
        <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      ) : null}

      {step === 'email' ? (
        <form onSubmit={handleRequest} className="space-y-4" noValidate>
          <Input
            label="Registered email address"
            name="email"
            type="email"
            icon={AtSign}
            autoComplete="email"
            placeholder="you@university.edu"
            value={email}
            onChange={updateField(setEmail)}
            required
          />
          <Button type="submit" loading={loading} className="w-full" size="lg" iconRight={ArrowRight}>
            {loading ? 'Sending code…' : 'Send reset code'}
          </Button>
        </form>
      ) : null}

      {step === 'otp' ? (
        <form onSubmit={handleVerify} className="space-y-4" noValidate>
          <Input
            label="One-time code"
            name="otp"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            maxLength={6}
            icon={ShieldCheck}
            placeholder="000000"
            hint="The code expires after 5 minutes and can only be used once."
            value={otp}
            onChange={handleOtpChange}
            required
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
            <span className="text-ink-500">
              Expires in <span className="font-semibold text-ink-800">{formatTime(otpExpiresAt - now)}</span>
            </span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendSecondsLeft > 0 || loading}
              className="font-semibold text-brand-600 transition hover:text-brand-700 disabled:cursor-not-allowed disabled:text-ink-400"
            >
              {resendSecondsLeft > 0 ? `Resend in ${resendSecondsLeft}s` : 'Resend code'}
            </button>
          </div>
          {otpSecondsLeft === 0 ? (
            <p className="text-xs font-medium text-rose-600">
              This code has expired. Resend a new code to continue.
            </p>
          ) : null}
          <Button
            type="submit"
            loading={loading}
            disabled={otpSecondsLeft === 0}
            className="w-full"
            size="lg"
            iconRight={ArrowRight}
          >
            {loading ? 'Verifying…' : 'Verify code'}
          </Button>
          <button
            type="button"
            onClick={handleStartOver}
            className="flex w-full items-center justify-center gap-1.5 text-sm font-semibold text-ink-500 transition hover:text-ink-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Use a different email
          </button>
        </form>
      ) : null}

      {step === 'password' ? (
        <form onSubmit={handleReset} className="space-y-4" noValidate>
          <div>
            <div className="relative">
              <Input
                label="New password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                icon={Lock}
                autoComplete="new-password"
                placeholder="Enter your new password"
                hint="Use at least 6 characters."
                value={password}
                onChange={updateField(setPassword)}
                className="pr-11"
                required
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
            value={confirmPassword}
            onChange={updateField(setConfirmPassword)}
            required
          />
          <div className="text-xs font-medium text-ink-500">
            Reset session expires in {formatTime(resetExpiresAt - now)}
          </div>
          <Button type="submit" loading={loading} className="w-full" size="lg" iconRight={ArrowRight}>
            {loading ? 'Saving password…' : 'Reset password'}
          </Button>
          <button
            type="button"
            onClick={handleStartOver}
            className="flex w-full items-center justify-center gap-1.5 text-sm font-semibold text-ink-500 transition hover:text-ink-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Start over
          </button>
        </form>
      ) : null}

      {step === 'success' ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <p className="mt-4 text-sm font-medium text-emerald-800">
            You can now sign in using your new password.
          </p>
          <Button onClick={goToLogin} className="mt-5 w-full" size="lg" iconRight={ArrowRight}>
            Go to login
          </Button>
          <p className="mt-3 text-xs text-emerald-700">Redirecting automatically…</p>
        </div>
      ) : null}

      {step !== 'success' ? (
        <p className="mt-6 text-center text-sm text-ink-500">
          Remembered your password?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Back to sign in
          </Link>
        </p>
      ) : null}
    </AuthLayout>
  );
}
