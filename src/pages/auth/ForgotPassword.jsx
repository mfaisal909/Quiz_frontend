
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MailCheck,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';

import AuthLayout from '../../components/AuthLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { authApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatTimer } from '../../utils/format.js';

const steps = [
  { key: 'email', label: 'Email' },
  { key: 'otp', label: 'Verify' },
  { key: 'password', label: 'New password' }
];

const OTP_COOLDOWN_SECONDS = 60;
const OTP_EXPIRY_SECONDS = 5 * 60;

const primaryButtonClass =
  'w-full !bg-brand-600 !text-white hover:!bg-brand-700 disabled:!opacity-60';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');

  const [passwords, setPasswords] = useState({
    newPassword: '',
    confirmPassword: ''
  });

  const [resetToken, setResetToken] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [otpExpiresIn, setOtpExpiresIn] = useState(0);
  const [showPassword, setShowPassword] = useState(false);

  // OTP countdown timer
  useEffect(() => {
    if (step !== 'otp') return undefined;

    const timer = window.setInterval(() => {
      setCooldown(value => Math.max(0, value - 1));
      setOtpExpiresIn(value => Math.max(0, value - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [step]);

  // Redirect after successful password reset
  useEffect(() => {
    if (step !== 'success') return undefined;

    const timer = window.setTimeout(() => {
      navigate('/login', { replace: true });
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [step, navigate]);

  const stepIndex = steps.findIndex(item => item.key === step);

  const updatePasswordField = event => {
    setPasswords(current => ({
      ...current,
      [event.target.name]: event.target.value
    }));

    if (error) setError('');
  };

  // Step 1: Send verification code
  const handleEmailSubmit = async event => {
    event.preventDefault();
    setError('');

    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      setError('Enter your registered email address.');
      return;
    }

    setLoading(true);

    try {
      await authApi.forgotPassword({
        email: normalizedEmail
      });

      setEmail(normalizedEmail);
      setOtp('');
      setCooldown(OTP_COOLDOWN_SECONDS);
      setOtpExpiresIn(OTP_EXPIRY_SECONDS);
      setStep('otp');

      toast.info(
        'If that email is registered, a 6-digit code is on its way.',
        { title: 'Check your inbox' }
      );
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          'Unable to send a verification code.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResend = async () => {
    if (cooldown > 0 || resending) return;

    setResending(true);
    setError('');

    try {
      await authApi.resendResetOtp({ email });

      setOtp('');
      setCooldown(OTP_COOLDOWN_SECONDS);
      setOtpExpiresIn(OTP_EXPIRY_SECONDS);

      toast.success(
        'A new verification code has been sent if the email is registered.',
        { title: 'Code sent' }
      );
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          'Unable to resend the verification code.'
        )
      );
    } finally {
      setResending(false);
    }
  };

  // Step 2: Verify OTP
  const handleOtpSubmit = async event => {
    event.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit code from your email.');
      return;
    }

    setLoading(true);

    try {
      const response = await authApi.verifyResetOtp({
        email,
        otp
      });

      setResetToken(response.data.data.resetToken);
      setStep('password');

      toast.success(
        'Code verified. Create your new password.',
        { title: 'Identity confirmed' }
      );
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          'Invalid or expired verification code.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Reset password
  const handleResetSubmit = async event => {
    event.preventDefault();
    setError('');

    if (passwords.newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await authApi.resetPassword({
        email,
        resetToken,
        newPassword: passwords.newPassword,
        confirmPassword: passwords.confirmPassword
      });

      setPasswords({
        newPassword: '',
        confirmPassword: ''
      });

      setStep('success');

      toast.success(
        'Your password has been reset successfully.',
        { title: 'Password updated' }
      );
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          'Unable to reset your password. Please start again.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // Change email and restart
  const changeEmail = () => {
    setStep('email');
    setOtp('');
    setResetToken('');
    setError('');
    setCooldown(0);
    setOtpExpiresIn(0);
  };

  return (
    <AuthLayout>
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
          Account recovery
        </p>

        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink-900">
          Reset your password
        </h1>

        <p className="mt-2 text-sm text-ink-500">
          Verify your registered email address and choose a new password.
        </p>
      </div>

      {/* Progress steps */}
      {step !== 'success' && (
        <div className="mb-6 flex items-center">
          {steps.map((item, index) => {
            const complete = index < stepIndex;
            const active = index === stepIndex;

            return (
              <div
                key={item.key}
                className="flex flex-1 items-center last:flex-none"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      complete || active
                        ? 'bg-brand-600 text-white'
                        : 'bg-ink-100 text-ink-400'
                    }`}
                  >
                    {complete ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      index + 1
                    )}
                  </span>

                  <span
                    className={`hidden text-xs font-semibold sm:inline ${
                      complete || active
                        ? 'text-ink-800'
                        : 'text-ink-400'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>

                {index < steps.length - 1 && (
                  <span
                    className={`mx-2 h-px flex-1 ${
                      index < stepIndex
                        ? 'bg-brand-400'
                        : 'bg-ink-200'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* OTP cooldown */}
      {cooldown > 0 && !resending && step !== 'success' && (
        <div className="mb-3 text-sm text-ink-500">
          Resend available in {formatTimer(cooldown)}
        </div>
      )}

      {/* STEP 1: EMAIL */}
      {step === 'email' && (
        <form
          onSubmit={handleEmailSubmit}
          className="space-y-4"
          noValidate
        >
          <Input
            label="Registered email address"
            name="email"
            type="email"
            icon={AtSign}
            autoComplete="email"
            placeholder="you@university.edu"
            value={email}
            onChange={event => {
              setEmail(event.target.value);
              if (error) setError('');
            }}
            hint="We will send a 6-digit verification code if this email is registered."
            required
          />

          <Button
            type="submit"
            loading={loading}
            className={primaryButtonClass}
            size="lg"
            iconRight={ArrowRight}
          >
            {loading ? 'Sending code…' : 'Send verification code'}
          </Button>

          <Link
            to="/login"
            className="flex items-center justify-center gap-1.5 pt-1 text-sm font-semibold text-ink-500 transition hover:text-ink-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </form>
      )}

      {/* STEP 2: OTP VERIFICATION */}
      {step === 'otp' && (
        <form
          onSubmit={handleOtpSubmit}
          className="space-y-4"
          noValidate
        >
          <div className="flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50/60 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
              <MailCheck className="h-5 w-5" />
            </span>

            <div>
              <p className="text-sm font-semibold text-ink-900">
                Check your email
              </p>

              <p className="mt-1 text-xs leading-relaxed text-ink-500">
                Enter the 6-digit code sent to{' '}
                <span className="font-semibold text-ink-700">
                  {email}
                </span>.
                It expires in 5 minutes and can only be used once.
              </p>
            </div>
          </div>

          <Input
            label="Verification code"
            name="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            placeholder="000000"
            value={otp}
            onChange={event => {
              setOtp(
                event.target.value.replace(/\D/g, '').slice(0, 6)
              );
              if (error) setError('');
            }}
            hint={
              otpExpiresIn > 0
                ? `Code expires in ${formatTimer(otpExpiresIn)}.`
                : 'This code has expired. Request a new one below.'
            }
            className="text-center text-lg font-semibold tracking-[0.4em]"
            required
          />

          <Button
            type="submit"
            loading={loading}
            className={primaryButtonClass}
            size="lg"
            iconRight={ArrowRight}
          >
            {loading ? 'Verifying…' : 'Verify code'}
          </Button>

          <div className="flex items-center justify-between gap-3 text-sm text-ink-500">
            <span>Didn't receive it?</span>

            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0 || resending}
              className="inline-flex items-center gap-1.5 font-semibold text-brand-600 transition hover:text-brand-700 disabled:cursor-not-allowed disabled:text-ink-400"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  resending ? 'animate-spin' : ''
                }`}
              />

              {resending
                ? 'Sending…'
                : cooldown > 0
                  ? `Resend in ${formatTimer(cooldown)}`
                  : 'Resend code'}
            </button>
          </div>

          <button
            type="button"
            onClick={changeEmail}
            className="flex w-full items-center justify-center gap-1.5 pt-1 text-sm font-semibold text-ink-500 transition hover:text-ink-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Use a different email
          </button>
        </form>
      )}

      {/* STEP 3: NEW PASSWORD */}
      {step === 'password' && (
        <form
          onSubmit={handleResetSubmit}
          className="space-y-4"
          noValidate
        >
          <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-600 shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </span>

            <div>
              <p className="text-sm font-semibold text-ink-900">
                Code verified
              </p>

              <p className="mt-1 text-xs leading-relaxed text-ink-500">
                Choose a new password for{' '}
                <span className="font-semibold text-ink-700">
                  {email}
                </span>.
                Passwords must be at least 8 characters.
              </p>
            </div>
          </div>

          <div className="relative">
            <Input
              label="New password"
              name="newPassword"
              type={showPassword ? 'text' : 'password'}
              icon={Lock}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={passwords.newPassword}
              onChange={updatePasswordField}
              className="pr-11"
              required
            />

            <button
              type="button"
              onClick={() =>
                setShowPassword(current => !current)
              }
              className="absolute bottom-2.5 right-2.5 rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
              aria-label={
                showPassword ? 'Hide password' : 'Show password'
              }
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          <Input
            label="Confirm new password"
            name="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            icon={KeyRound}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={passwords.confirmPassword}
            onChange={updatePasswordField}
            required
          />

          <Button
            type="submit"
            loading={loading}
            className={primaryButtonClass}
            size="lg"
            iconRight={ArrowRight}
          >
            {loading ? 'Resetting password…' : 'Reset password'}
          </Button>

          <button
            type="button"
            onClick={changeEmail}
            className="flex w-full items-center justify-center gap-1.5 pt-1 text-sm font-semibold text-ink-500 transition hover:text-ink-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Start over
          </button>
        </form>
      )}

      {/* SUCCESS */}
      {step === 'success' && (
        <div className="space-y-5">
          <div className="flex flex-col items-center rounded-xl border border-emerald-100 bg-emerald-50/60 px-5 py-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm">
              <CheckCircle2 className="h-7 w-7" />
            </span>

            <h2 className="mt-4 font-display text-xl font-bold text-ink-900">
              Password updated
            </h2>

            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-500">
              Your password has been reset securely. You can now sign in with your new password.
            </p>
          </div>

          <Button
            type="button"
            onClick={() => navigate('/login', { replace: true })}
            className={primaryButtonClass}
            size="lg"
            iconRight={ArrowRight}
          >
            Continue to sign in
          </Button>

          <p className="text-center text-xs text-ink-400">
            Redirecting to the sign-in page automatically…
          </p>
        </div>
      )}
    </AuthLayout>
  );
}
