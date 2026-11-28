import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../utils/format.js';

const ToastContext = createContext(null);

const styles = {
  success: {
    icon: CheckCircle2,
    iconClass: 'text-emerald-600',
    bar: 'bg-emerald-500'
  },
  error: {
    icon: AlertCircle,
    iconClass: 'text-rose-600',
    bar: 'bg-rose-500'
  },
  warning: {
    icon: AlertTriangle,
    iconClass: 'text-amber-600',
    bar: 'bg-amber-500'
  },
  info: {
    icon: Info,
    iconClass: 'text-brand-600',
    bar: 'bg-brand-500'
  }
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (type, message, { title, duration = 4500 } = {}) => {
      idRef.current += 1;
      const id = idRef.current;
      const toast = { id, type, message, title };
      setToasts((current) => [...current.slice(-3), toast]);
      if (duration > 0) {
        window.setTimeout(() => {
          setToasts((current) => current.filter((item) => item.id !== id));
        }, duration);
      }
      return id;
    },
    []
  );

  const value = useMemo(
    () => ({
      push,
      dismiss,
      success: (message, options) => push('success', message, options),
      error: (message, options) => push('error', message, options),
      warning: (message, options) => push('warning', message, options),
      info: (message, options) => push('info', message, options)
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[120] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[380px]">
        {toasts.map((toast) => {
          const style = styles[toast.type] || styles.info;
          const Icon = style.icon;
          return (
            <div
              key={toast.id}
              className="pointer-events-auto relative w-full overflow-hidden rounded-xl border border-ink-200/80 bg-white p-4 pr-10 shadow-soft animate-slide-in"
              role="status"
            >
              <span className={cn('absolute inset-y-0 left-0 w-1', style.bar)} />
              <div className="flex gap-3">
                <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', style.iconClass)} />
                <div className="min-w-0">
                  {toast.title ? (
                    <p className="text-sm font-semibold text-ink-900">{toast.title}</p>
                  ) : null}
                  <p className={cn('text-sm text-ink-600', toast.title && 'mt-0.5')}>
                    {toast.message}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="absolute right-2 top-2 rounded-md p-1 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
