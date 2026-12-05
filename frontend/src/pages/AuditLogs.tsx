import { FolderPlus, ScrollText, SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import type { AuditLog, AuditPage, AuditPayload } from '../api/types';
import { ActionBadge, EmptyState, ErrorState, InlineError, PageHeader, SkeletonRows, Spinner } from '../components/ui';
import { useProjects, useSelectedProject } from '../hooks/useProjects';
import { ACTION_LABEL, ACTION_ORDER } from '../lib/actions';
import { errorMessage, statusOf } from '../lib/errors';
import { formatDateTime, formatMs, formatNumber } from '../lib/format';

interface Filters {
  action: string;
  provider: string;
  requestId: string;
  start: string;
  end: string;
}

const NO_FILTERS: Filters = { action: '', provider: '', requestId: '', start: '', end: '' };

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

export default function AuditLogs() {
  const projects = useProjects();
  const [projectId, setProjectId] = useSelectedProject(projects.data);
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [selected, setSelected] = useState<AuditLog | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const hasProjects = (projects.data?.length ?? 0) > 0;
  const update = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);
  const activeFilters = Object.values(filters).filter(Boolean).length;

  return (
    <>
      <PageHeader
        title="Audit log"
        description="One row per call made with a valid project key. Stored bodies are masked unless raw storage is on."
        actions={
          hasProjects && (
            <>
              <label className="sr-only" htmlFor="audit-project">
                Project
              </label>
              <select
                id="audit-project"
                className="control w-auto max-w-full"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
              >
                {projects.data?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </>
          )
        }
      />

      {projects.loading && !projects.data ? (
        <div className="panel">
          <SkeletonRows rows={5} />
        </div>
      ) : projects.error ? (
        <div className="panel">
          <ErrorState error={projects.error} onRetry={projects.reload} />
        </div>
      ) : !hasProjects ? (
        <div className="panel">
          <EmptyState
            icon={<FolderPlus className="h-6 w-6" />}
            title="No projects yet"
            action={
              <Link to="/projects" className="btn-primary">
                Go to projects
              </Link>
            }
          >
            Audit rows belong to a project. Create one and send a request with its API key.
          </EmptyState>
        </div>
      ) : (
        <>
          <button
            type="button"
            className="btn-secondary mb-4 lg:hidden"
            aria-expanded={showFilters}
            aria-controls="audit-filters"
            onClick={() => setShowFilters((open) => !open)}
          >
            <SlidersHorizontal aria-hidden className="h-4 w-4" />
            {showFilters ? 'Hide filters' : 'Filters'}
            {activeFilters > 0 && ` (${activeFilters})`}
          </button>
          <fieldset
            id="audit-filters"
            className={`${showFilters ? 'grid' : 'hidden'} mb-6 gap-4 sm:grid-cols-2 lg:grid lg:grid-cols-[minmax(144px,1fr)_1fr_1.2fr_1.3fr_1.3fr_auto] lg:items-end`}
          >
            <legend className="sr-only">Filters</legend>
            <div>
              <label htmlFor="f-action" className="field-label">
                Action
              </label>
              <select
                id="f-action"
                className="control"
                value={filters.action}
                onChange={(e) => update({ action: e.target.value })}
              >
                <option value="">All actions</option>
                {ACTION_ORDER.map((a) => (
                  <option key={a} value={a}>
                    {ACTION_LABEL[a]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-provider" className="field-label">
                Provider
              </label>
              <input
                id="f-provider"
                className="control"
                placeholder="openai"
                value={filters.provider}
                onChange={(e) => update({ provider: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="f-request" className="field-label">
                Request ID
              </label>
              <input
                id="f-request"
                className="control mono"
                spellCheck={false}
                value={filters.requestId}
                onChange={(e) => update({ requestId: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="f-start" className="field-label">
                From
              </label>
              <input
                id="f-start"
                type="datetime-local"
                className="control"
                value={filters.start}
                onChange={(e) => update({ start: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="f-end" className="field-label">
                To
              </label>
              <input
                id="f-end"
                type="datetime-local"
                className="control"
                value={filters.end}
                onChange={(e) => update({ end: e.target.value })}
              />
            </div>
            <button type="button" className="btn-ghost" onClick={() => setFilters(NO_FILTERS)} disabled={!filtered}>
              Clear
            </button>
          </fieldset>

          {projectId && <LogTable projectId={projectId} filters={filters} filtered={filtered} onSelect={setSelected} />}
        </>
      )}

      {selected && <LogDrawer projectId={projectId} log={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

function LogTable({
  projectId,
  filters,
  filtered,
  onSelect,
}: {
  projectId: string;
  filters: Filters;
  filtered: boolean;
  onSelect: (log: AuditLog) => void;
}) {
  // Text inputs wait for a pause in typing; selects and dates apply at once.
  const provider = useDebounced(filters.provider.trim(), 300);
  const requestId = useDebounced(filters.requestId.trim(), 300);
  const { action, start, end } = filters;

  const [items, setItems] = useState<AuditLog[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const generation = useRef(0);

  const fetchPage = useCallback(
    async (after: string | null) => {
      const params: Record<string, string | number> = { limit: 50 };
      if (after) params.cursor = after;
      if (action) params.action_taken = action;
      if (provider) params.provider = provider;
      if (requestId) params.request_id = requestId;
      if (start) params.start_time = new Date(start).toISOString();
      if (end) params.end_time = new Date(end).toISOString();
      return (await api.get<AuditPage>(`/admin/projects/${projectId}/audit-logs`, { params })).data;
    },
    [projectId, action, provider, requestId, start, end],
  );

  const loadFirst = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true);
    setError(null);
    try {
      const page = await fetchPage(null);
      if (current !== generation.current) return;
      setItems(page.items);
      setCursor(page.next_cursor);
      setTotal(page.total_count);
    } catch (err) {
      if (current === generation.current) setError(err);
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [fetchPage]);

  useEffect(() => {
    void loadFirst();
  }, [loadFirst]);

  const loadMore = async () => {
    if (!cursor) return;
    const current = generation.current;
    setLoadingMore(true);
    try {
      const page = await fetchPage(cursor);
      if (current !== generation.current) return;
      setItems((prev) => [...prev, ...page.items]);
      setCursor(page.next_cursor);
    } catch (err) {
      setError(err);
    } finally {
      setLoadingMore(false);
    }
  };

  if (error && items.length === 0) {
    return (
      <div className="panel">
        <ErrorState error={error} onRetry={loadFirst} title="Could not load the audit log" />
      </div>
    );
  }

  return (
    <>
      <div className="mb-2 flex min-h-6 items-center justify-between gap-4 text-sm text-ink-600" aria-live="polite">
        <span>
          {loading
            ? 'Loading…'
            : `${formatNumber(items.length)} of ${formatNumber(total)} ${total === 1 ? 'call' : 'calls'}`}
        </span>
      </div>
      <div className="panel overflow-hidden">
        {loading && items.length === 0 ? (
          <SkeletonRows rows={8} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ScrollText className="h-6 w-6" />}
            title={filtered ? 'No calls match' : 'No calls recorded yet'}
          >
            {filtered
              ? 'Try a wider time range or clear the filters.'
              : 'Rows appear here as soon as an application calls /v1/chat/completions with one of this project’s keys.'}
          </EmptyState>
        ) : (
          <div className={`transition-opacity ${loading ? 'opacity-60' : ''}`}>
            <ul className="divide-y divide-ink-100 sm:hidden">
              {items.map((log) => (
                <li key={log.id}>
                  <button
                    type="button"
                    className="flex w-full flex-col gap-2 px-4 py-3 text-left hover:bg-ink-50"
                    onClick={() => onSelect(log)}
                  >
                    <span className="flex w-full items-center justify-between gap-4">
                      <span className="text-sm text-ink-900">{formatDateTime(log.timestamp)}</span>
                      <span className={`mono ${log.status_code >= 400 ? 'text-danger-700' : 'text-ink-700'}`}>
                        {log.status_code}
                      </span>
                    </span>
                    <span className="flex w-full items-center justify-between gap-4">
                      <ActionBadge action={log.action_taken} />
                      <span className="mono truncate text-ink-700">{log.model}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto sm:block">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Action</th>
                    <th scope="col" className="hidden md:table-cell">
                      Model
                    </th>
                    <th scope="col" className="hidden lg:table-cell">
                      Provider
                    </th>
                    <th scope="col" className="hidden text-right sm:table-cell">
                      Latency
                    </th>
                    <th scope="col" className="hidden text-right lg:table-cell">
                      Tokens
                    </th>
                    <th scope="col" className="text-right">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((log) => (
                    <tr
                      key={log.id}
                      className="cursor-pointer transition-colors hover:bg-ink-50"
                      onClick={() => onSelect(log)}
                    >
                      <td className="whitespace-nowrap">
                        <button
                          type="button"
                          className="text-left text-sm text-ink-900 underline-offset-4 hover:underline"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelect(log);
                          }}
                        >
                          {formatDateTime(log.timestamp)}
                          <span className="sr-only">, open details</span>
                        </button>
                      </td>
                      <td>
                        <ActionBadge action={log.action_taken} />
                      </td>
                      <td className="mono hidden max-w-[16rem] truncate text-ink-800 md:table-cell">{log.model}</td>
                      <td className="hidden text-sm text-ink-700 lg:table-cell">{log.provider}</td>
                      <td className="whitespace-nowrap text-right text-sm tabular-nums text-ink-700">
                        {formatMs(log.latency_ms)}
                      </td>
                      <td className="hidden text-right text-sm tabular-nums text-ink-700 lg:table-cell">
                        {formatNumber(log.input_tokens + log.output_tokens)}
                      </td>
                      <td className="mono text-right tabular-nums">
                        <span className={log.status_code >= 400 ? 'text-danger-700' : 'text-ink-700'}>
                          {log.status_code}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      {error && items.length > 0 && (
        <div className="mt-4">
          <InlineError message={errorMessage(error)} />
        </div>
      )}
      {cursor && (
        <div className="mt-4 flex justify-center">
          <button type="button" className="btn-secondary" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? 'Loading…' : 'Load 50 more'}
          </button>
        </div>
      )}
    </>
  );
}

function LogDrawer({ projectId, log, onClose }: { projectId: string; log: AuditLog; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [payload, setPayload] = useState<AuditPayload | null>(null);
  const [payloadState, setPayloadState] = useState<'loading' | 'ready' | 'none' | 'error'>('loading');
  const [payloadError, setPayloadError] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);
  const [rawError, setRawError] = useState<string | null>(null);
  const [rawLoading, setRawLoading] = useState(false);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    setPayloadState('loading');
    api
      .get<AuditPayload>(`/admin/projects/${projectId}/audit-logs/${log.id}`)
      .then((res) => {
        if (cancelled) return;
        setPayload(res.data);
        setPayloadState('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        // Rate-limited calls (and rows whose bodies passed retention) have no payload.
        if (statusOf(err) === 404) setPayloadState('none');
        else {
          setPayloadError(errorMessage(err));
          setPayloadState('error');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, log.id]);

  const toggleRaw = async () => {
    if (showRaw) {
      setShowRaw(false);
      return;
    }
    setRawError(null);
    if (payload && 'raw_request' in payload) {
      setShowRaw(true);
      return;
    }
    setRawLoading(true);
    try {
      const res = await api.get<AuditPayload>(`/admin/projects/${projectId}/audit-logs/${log.id}`, {
        params: { include_raw: true },
      });
      setPayload(res.data);
      setShowRaw(true);
    } catch (err) {
      setRawError(
        statusOf(err) === 403
          ? 'Raw payloads are limited to accounts listed in ADMIN_EMAILS.'
          : errorMessage(err, 'Could not load the raw payload.'),
      );
    } finally {
      setRawLoading(false);
    }
  };

  const request = showRaw ? payload?.raw_request : payload?.masked_request;
  const response = showRaw ? payload?.raw_response : payload?.masked_response;
  const summary = log.threat_summary ?? {};

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-ink-950/40" aria-hidden onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="relative flex h-full w-full max-w-drawer flex-col bg-white shadow-lg"
      >
        <header className="flex items-start justify-between gap-4 border-b border-ink-200 px-6 py-4">
          <div className="min-w-0">
            <h2 id="drawer-title" className="text-lg">
              Call details
            </h2>
            <p className="mono mt-1 break-all text-ink-600">{log.request_id}</p>
          </div>
          <button ref={closeRef} type="button" className="icon-btn -mr-2" onClick={onClose} aria-label="Close details">
            <X aria-hidden className="h-6 w-6" />
          </button>
        </header>

        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
            <Detail label="Action">
              <ActionBadge action={log.action_taken} />
            </Detail>
            <Detail label="Status">
              <span className="mono">{log.status_code}</span>
            </Detail>
            <Detail label="Time">{formatDateTime(log.timestamp)}</Detail>
            <Detail label="Model">
              <span className="mono break-all">{log.model}</span>
            </Detail>
            <Detail label="Provider">{log.provider}</Detail>
            <Detail label="Latency">{formatMs(log.latency_ms)}</Detail>
            <Detail label="Tokens">
              {formatNumber(log.input_tokens)} in / {formatNumber(log.output_tokens)} out
            </Detail>
            <Detail label="Client IP">
              <span className="mono">{log.client_ip ?? 'Unknown'}</span>
            </Detail>
          </dl>

          {Object.keys(summary).length > 0 && <ThreatSummary summary={summary} />}

          <section aria-labelledby="payload-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="payload-heading" className="text-base">
                {showRaw ? 'Raw payload' : 'Stored payload (masked)'}
              </h3>
              {payloadState === 'ready' && (
                <button type="button" className="btn-secondary" onClick={toggleRaw} disabled={rawLoading}>
                  {rawLoading ? 'Loading…' : showRaw ? 'Show masked' : 'Show raw'}
                </button>
              )}
            </div>
            {rawError && (
              <div className="mt-4">
                <InlineError message={rawError} />
              </div>
            )}
            {showRaw && <p className="mt-2 text-sm text-ink-600">This read was recorded in payload_access_logs.</p>}

            <div className="mt-4 space-y-4">
              {payloadState === 'loading' && <Spinner label="Loading payload" />}
              {payloadState === 'none' && (
                <p className="rounded border border-ink-200 bg-ink-50 p-4 text-ink-700">
                  No body is stored for this call. Rate-limited calls never store one, and bodies older than the
                  project&apos;s retention are deleted.
                </p>
              )}
              {payloadState === 'error' && <InlineError message={payloadError} />}
              {payloadState === 'ready' && (
                <>
                  <PayloadBlock title="Request" body={request} raw={showRaw} />
                  <PayloadBlock title="Response" body={response} raw={showRaw} />
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-ink-600">{label}</dt>
      <dd className="mt-1 text-ink-900">{children}</dd>
    </div>
  );
}

interface InjectionSummary {
  blocked?: boolean;
  score?: number;
  signals?: { name: string; evidence: string }[];
}

function ThreatSummary({ summary }: { summary: Record<string, unknown> }) {
  const injection = summary.injection as InjectionSummary | undefined;
  const pii = summary.pii as Record<string, number> | undefined;
  const rate = summary.rate_limit as { limit_per_minute?: number; retry_after_seconds?: number } | undefined;

  return (
    <section aria-labelledby="threat-heading" className="space-y-4">
      <h3 id="threat-heading" className="text-base">
        Findings
      </h3>
      {injection && (
        <div className="rounded border border-danger-200 bg-danger-50 p-4">
          <p className="font-medium text-danger-800">
            Prompt injection {injection.blocked ? 'blocked' : 'signals below threshold'}
            {typeof injection.score === 'number' && (
              <span className="font-normal"> · score {injection.score.toFixed(2)}</span>
            )}
          </p>
          {injection.signals && injection.signals.length > 0 && (
            <ul className="mt-2 space-y-1">
              {injection.signals.map((s, i) => (
                <li key={i} className="text-sm text-danger-800">
                  <span className="font-medium">{s.name}</span>
                  <span className="mono block break-words text-danger-700">{s.evidence}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {pii && Object.keys(pii).length > 0 && (
        <div className="rounded border border-warning-200 bg-warning-50 p-4">
          <p className="font-medium text-warning-800">Personal data masked before forwarding</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {Object.entries(pii).map(([kind, count]) => (
              <li
                key={kind}
                className="mono rounded-sm bg-white px-2 text-warning-800 ring-1 ring-inset ring-warning-200"
              >
                {kind} × {count}
              </li>
            ))}
          </ul>
        </div>
      )}
      {rate && (
        <div className="rounded border border-notice-200 bg-notice-50 p-4 text-notice-800">
          <p className="font-medium">Over the per-key rate limit</p>
          <p className="mt-1 text-sm">
            Limit {rate.limit_per_minute ?? '?'} per minute; the client was told to retry after{' '}
            {rate.retry_after_seconds ?? '?'} s.
          </p>
        </div>
      )}
      <details className="text-sm">
        <summary className="cursor-pointer text-ink-600 hover:text-ink-900">threat_summary JSON</summary>
        <pre className="mono mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded border border-ink-200 bg-ink-50 p-4 text-ink-800">
          {JSON.stringify(summary, null, 2)}
        </pre>
      </details>
    </section>
  );
}

function prettyJson(body: string): string {
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}

function PayloadBlock({ title, body, raw }: { title: string; body: string | null | undefined; raw: boolean }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-ink-700">{title}</p>
      {body ? (
        <pre
          className={`mono max-h-80 overflow-auto whitespace-pre-wrap break-words rounded border p-4 ${
            raw ? 'border-warning-200 bg-warning-50 text-ink-900' : 'border-ink-200 bg-ink-50 text-ink-800'
          }`}
        >
          {prettyJson(body)}
        </pre>
      ) : (
        <p className="text-sm text-ink-600">
          {raw ? 'Not stored. Raw bodies are kept only when STORE_RAW_PAYLOADS=true.' : 'Empty.'}
        </p>
      )}
    </div>
  );
}
