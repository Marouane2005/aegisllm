import { AlertTriangle, Loader2, RotateCw } from 'lucide-react';
import { ReactNode, useId } from 'react';
import { ACTION_BADGE, actionLabel } from '../lib/actions';
import { errorMessage } from '../lib/errors';

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-2 text-sm text-ink-600">{eyebrow}</div>}
        <h1 className="text-2xl md:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-prose text-ink-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && !error && (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-ink-600" role="status">
      <Loader2 aria-hidden className="h-4 w-4 animate-spin motion-reduce:animate-none" />
      <span className="text-sm">{label}</span>
    </span>
  );
}

/** Placeholder rows shown while a list loads. */
export function SkeletonRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-4" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-4 animate-pulse rounded-sm bg-ink-100 motion-reduce:animate-none" />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 px-6 py-12 md:items-center md:text-center">
      {icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-ink-100 text-ink-600" aria-hidden>
          {icon}
        </div>
      )}
      <h2 className="text-lg">{title}</h2>
      {children && <div className="w-full min-w-0 max-w-prose text-ink-600">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
  title = 'Could not load this view',
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}) {
  return (
    <div className="flex flex-col items-start gap-3 px-6 py-12 md:items-center md:text-center" role="alert">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-danger-50 text-danger-700" aria-hidden>
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="text-lg">{title}</h2>
      <p className="max-w-prose text-ink-600">{errorMessage(error)}</p>
      {onRetry && (
        <button type="button" className="btn-secondary mt-2" onClick={onRetry}>
          <RotateCw aria-hidden className="h-4 w-4" />
          Try again
        </button>
      )}
    </div>
  );
}

export function InlineError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      className="flex items-start gap-2 rounded border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-800"
      role="alert"
    >
      <AlertTriangle aria-hidden className="mt-px h-4 w-4 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export function ActionBadge({ action }: { action: string }) {
  const tone = ACTION_BADGE[action] ?? 'bg-ink-100 text-ink-700 ring-ink-200';
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 text-xs font-medium leading-6 ring-1 ring-inset ${tone}`}
    >
      {actionLabel(action)}
    </span>
  );
}

export function StatusBadge({
  active,
  on = 'Active',
  off = 'Disabled',
}: {
  active: boolean;
  on?: string;
  off?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap text-sm ${active ? 'text-ink-900' : 'text-ink-600'}`}
    >
      <span aria-hidden className={`h-2 w-2 rounded-full ${active ? 'bg-accent-500' : 'bg-ink-300'}`} />
      {active ? on : off}
    </span>
  );
}
