
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, NavLink, Outlet, useLocation } from 'react-router-dom';

import {
  Activity,
  BarChart3,
  BookOpenCheck,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
  UsersRound,
  X
} from 'lucide-react';

import { useAuth } from '../context/AuthContext.jsx';
import { cn, initials } from '../utils/format.js';
import Badge from './ui/Badge.jsx';

const studentNav = [
  {
    title: 'Learning',
    items: [
      {
        to: '/student/dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        end: true
      },
      {
        to: '/student/quizzes',
        label: 'Available Quizzes',
        icon: BookOpenCheck
      }
    ]
  },
  {
    title: 'Performance',
    items: [
      {
        to: '/student/results',
        label: 'My Results',
        icon: BarChart3
      },
      {
        to: '/student/attempts',
        label: 'Attempt History',
        icon: ClipboardList
      }
    ]
  },
  {
    title: 'Account',
    items: [
      {
        to: '/student/profile',
        label: 'Profile & Security',
        icon: UserRound
      }
    ]
  }
];

const teacherNav = [
  {
    title: 'Teaching',
    items: [
      {
        to: '/teacher/dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        end: true
      },
      {
        to: '/teacher/subject',
        label: 'Subject Management',
        icon: BookOpenCheck
      },
      {
        to: '/teacher/quizzes',
        label: 'Quiz Management',
        icon: BookOpenCheck
      },
      {
        to: '/teacher/students',
        label: 'Student Accounts',
        icon: UsersRound
      }
    ]
  },
  {
    title: 'Monitoring',
    items: [
      {
        to: '/teacher/results',
        label: 'Result Management',
        icon: GraduationCap
      },
      {
        to: '/teacher/attempts',
        label: 'Attempt Monitoring',
        icon: Activity
      }
    ]
  },
  {
    title: 'Account',
    items: [
      {
        to: '/teacher/profile',
        label: 'Profile & Security',
        icon: UserRound
      }
    ]
  }
];

export default function DashboardLayout() {
  // Authentication context
  const { user, logout, isTeacher } = useAuth();

  // React Router hooks
  // IMPORTANT: Hooks must be called at the top level of the component.
  const navigate = useNavigate();
  const location = useLocation();

  // Local state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Select navigation based on user role
  const navigation = isTeacher ? teacherNav : studentNav;

  // Close mobile sidebar whenever route changes
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Calculate current page title
  const currentLabel = useMemo(() => {
    const items = navigation.flatMap((section) => section.items);

    const match = items
      .filter(
        (item) =>
          location.pathname === item.to ||
          location.pathname.startsWith(`${item.to}/`)
      )
      .sort((a, b) => b.to.length - a.to.length)[0];

    return match?.label || 'Overview';
  }, [navigation, location.pathname]);

  // Logout handler
  const handleLogout = () => {
    const confirmed = window.confirm(
      'Are you sure you want to sign out?'
    );

    if (!confirmed) return;

    logout();
    navigate('/login', { replace: true });
  };

  // Sidebar
  const sidebar = (
    <div className="flex h-full flex-col bg-ink-950 text-white">

      {/* Logo and Branding */}
      <div className="flex items-center gap-3 px-5 pb-6 pt-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 font-display text-sm font-extrabold shadow-lg shadow-brand-950/40">
          SQ
        </div>

        <div>
          <p className="font-display text-sm font-bold tracking-tight">
            SmartQuiz
          </p>
          <p className="text-[11px] text-ink-400">
            University Examination Portal
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="ml-auto rounded-md p-1.5 text-ink-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        {navigation.map((section) => (
          <div key={section.title}>

            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-500">
              {section.title}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                      isActive
                        ? 'bg-brand-600 text-white shadow-lg shadow-brand-950/30'
                        : 'text-ink-300 hover:bg-white/5 hover:text-white'
                    )
                  }
                >
                  <item.icon className="h-[18px] w-[18px] shrink-0" />
                  {item.label}
                </NavLink>
              ))}
            </div>

          </div>
        ))}
      </nav>

      {/* Student Security Notice */}
      {user?.role === 'student' ? (
        <div className="mx-3 mb-3 rounded-xl border border-white/10 bg-white/5 p-3.5">

          <div className="flex items-center gap-2 text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            <p className="text-xs font-semibold">
              Secure exam mode
            </p>
          </div>

          <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
            Fullscreen and focus monitoring activates when an assessment begins.
          </p>

        </div>
      ) : null}

      {/* User Profile and Logout */}
      <div className="border-t border-white/10 p-3">

        <div className="flex items-center gap-3 rounded-xl px-2 py-2">

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500/20 text-xs font-bold text-brand-200 ring-1 ring-brand-400/30">
            {initials(user?.name)}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {user?.name}
            </p>

            <p className="truncate text-[11px] capitalize text-ink-400">
              {user?.role}
            </p>
          </div>

          {/* Logout Button */}
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-md p-2 text-ink-400 transition hover:bg-white/10 hover:text-white"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>

        </div>
      </div>

    </div>
  );

  return (
    <div className="min-h-screen bg-ink-50">

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        {sidebar}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">

          <div
            className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />

          <aside className="relative h-full w-[280px] max-w-[85vw] animate-slide-in shadow-2xl">
            {sidebar}
          </aside>

        </div>
      ) : null}

      {/* Main Content */}
      <div className="lg:pl-64">

        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-ink-200/70 bg-white/90 backdrop-blur">

          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Page Title */}
            <div className="min-w-0 flex-1">

              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-400">
                {isTeacher
                  ? 'Teacher workspace'
                  : 'Student workspace'}
              </p>

              <p className="truncate font-display text-sm font-bold text-ink-900">
                {currentLabel}
              </p>

            </div>

            {/* Student ID */}
            {user?.role === 'student' && user?.studentId ? (
              <Badge tone="neutral" className="hidden sm:inline-flex">
                {user.studentId}
              </Badge>
            ) : null}

            {/* Header User Information */}
            <div className="hidden items-center gap-2 rounded-lg border border-ink-200 py-1.5 pl-1.5 pr-3 sm:flex">

              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold text-white">
                {initials(user?.name)}
              </div>

              <div className="leading-tight">

                <p className="max-w-[140px] truncate text-xs font-semibold text-ink-800">
                  {user?.name}
                </p>

                <p className="text-[10px] capitalize text-ink-400">
                  {user?.role}
                </p>

              </div>

              <ChevronDown className="h-3.5 w-3.5 text-ink-400" />

            </div>

          </div>
        </header>

        {/* Page Content */}
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

          <div className="mx-auto max-w-7xl animate-fade-in">
            <Outlet />
          </div>

        </main>

      </div>
    </div>
  );
}
