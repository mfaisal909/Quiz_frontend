import { BarChart3, GraduationCap, ShieldCheck, Timer } from 'lucide-react';
import { Link } from 'react-router-dom';

const features = [
  {
    icon: Timer,
    title: 'Timed assessments',
    description: 'Live countdowns with automatic submission when time expires.'
  },
  {
    icon: ShieldCheck,
    title: 'Exam integrity monitoring',
    description: 'Fullscreen and focus tracking with configurable violation limits.'
  },
  {
    icon: BarChart3,
    title: 'Instant performance insights',
    description: 'Automatic grading, pass/fail results, and detailed analytics.'
  }
];

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-ink-50 lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink-950 px-12 py-10 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-950 via-ink-950 to-ink-950" />
        <div className="absolute inset-0 grid-pattern opacity-60" />
        <div className="absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-brand-600/20 blur-3xl" />
        <div className="absolute -bottom-20 right-0 h-80 w-80 rounded-full bg-violet-600/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 font-display text-sm font-extrabold shadow-lg">
            SQ
          </div>
          <div>
            <p className="font-display text-base font-bold">SmartQuiz</p>
            <p className="text-xs text-ink-400">University Examination Portal</p>
          </div>
        </div>

        <div className="relative my-auto max-w-lg py-12">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-ink-200">
            <GraduationCap className="h-3.5 w-3.5" />
            Built for modern university assessment
          </p>
          <h1 className="text-balance font-display text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
            Examinations with clarity, security, and confidence.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-300">
            A focused assessment environment for students and a complete management suite for
            instructors.
          </p>

          <div className="mt-10 space-y-5">
            {features.map((feature) => (
              <div key={feature.title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand-200 ring-1 ring-white/10">
                  <feature.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{feature.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-400">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative rounded-xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-semibold text-ink-200">Important note on proctoring</p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
            Browser-based monitoring discourages tab switching and leaving the exam screen. It cannot
            fully lock a student&apos;s computer or block operating-system shortcuts.
          </p>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between border-b border-ink-200/70 bg-white px-5 py-4 lg:hidden">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 font-display text-xs font-extrabold text-white">
              SQ
            </span>
            <span className="font-display text-sm font-bold text-ink-900">SmartQuiz</span>
          </Link>
          <span className="text-[11px] font-medium text-ink-400">University Examination Portal</span>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
