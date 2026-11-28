import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/ui/Button.jsx';
import { getHomePath } from '../utils/format.js';

export default function NotFound() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-950 px-4 py-16">
      <div className="absolute inset-0 grid-pattern opacity-30" />
      <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-brand-600/20 blur-3xl" />
      <div className="absolute -right-24 bottom-1/4 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />

      <div className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-white/5 p-8 text-center text-white shadow-soft backdrop-blur-sm">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500/20 text-brand-200 ring-1 ring-brand-400/30">
          <Compass className="h-7 w-7" />
        </span>
        <p className="mt-6 font-display text-6xl font-extrabold tracking-tight text-white/90">404</p>
        <h1 className="mt-2 font-display text-2xl font-bold">Page not found</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-400">
          The page you are looking for may have been moved, deleted, or never existed.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="ghost"
            icon={ArrowLeft}
            onClick={() => navigate(-1)}
            className="text-white hover:bg-white/10 hover:text-white"
          >
            Go back
          </Button>
          <Button icon={Home} onClick={() => navigate(getHomePath(user))}>
            {user ? 'Open dashboard' : 'Sign in'}
          </Button>
        </div>
      </div>
    </div>
  );
}
