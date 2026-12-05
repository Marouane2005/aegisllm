import { Activity, FolderPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import type { Metrics } from '../api/types';
import { EmptyState, ErrorState, PageHeader, SkeletonRows } from '../components/ui';
import { useProjects, useSelectedProject } from '../hooks/useProjects';
import { useResource } from '../hooks/useResource';
import {
  ACTION_DESCRIPTION,
  ACTION_LABEL,
  ACTION_MARK,
  ACTION_MARK_FALLBACK,
  ACTION_ORDER,
  type Action,
} from '../lib/actions';
import { formatMs, formatNumber, formatPercent } from '../lib/format';

const WINDOWS = [
  { hours: 1, label: 'Last hour' },
  { hours: 24, label: 'Last 24 hours' },
  { hours: 168, label: 'Last 7 days' },
  { hours: 720, label: 'Last 30 days' },
];

export default function Dashboard() {
  const projects = useProjects();
  const [projectId, setProjectId] = useSelectedProject(projects.data);
  const [hours, setHours] = useState(24);

  const hasProjects = (projects.data?.length ?? 0) > 0;

  const controls = hasProjects && (
    <>
      <label className="sr-only" htmlFor="overview-project">
        Project
      </label>
      <select
        id="overview-project"
        className="control w-auto min-w-0 max-w-full"
        value={projectId}
        onChange={(e) => setProjectId(e.target.value)}
      >
        {projects.data?.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor="overview-window">
        Time window
      </label>
      <select
        id="overview-window"
        className="control w-auto"
        value={hours}
        onChange={(e) => setHours(Number(e.target.value))}
      >
        {WINDOWS.map((w) => (
          <option key={w.hours} value={w.hours}>
            {w.label}
          </option>
        ))}
      </select>
    </>
  );

  return (
    <>
      <PageHeader
        title="Overview"
        description="What the gateway did with requests for one project."
        actions={controls}
      />
      {projects.loading && !projects.data ? (
        <div className="panel">
          <SkeletonRows rows={4} />
        </div>
      ) : projects.error ? (
        <div className="panel">
          <ErrorState error={projects.error} onRetry={projects.reload} />
        </div>
      ) : !hasProjects ? (
        <div className="panel">
          <EmptyState
            icon={<FolderPlus className="h-6 w-6" />}
            title="Create a project to get started"
            action={
              <Link to="/projects" className="btn-primary">
                Go to projects
              </Link>
            }
          >
            A project holds the API keys your applications use, the upstream provider key, and the audit log for those
            calls.
          </EmptyState>
        </div>
      ) : (
        projectId && <ProjectMetrics projectId={projectId} hours={hours} />
      )}
    </>
  );
}

function ProjectMetrics({ projectId, hours }: { projectId: string; hours: number }) {
  const metrics = useResource(
    async () => (await api.get<Metrics>(`/admin/projects/${projectId}/metrics`, { params: { hours } })).data,
    [projectId, hours],
  );

  if (metrics.error) {
    return (
      <div className="panel">
        <ErrorState error={metrics.error} onRetry={metrics.reload} title="Could not load metrics" />
      </div>
    );
  }
  if (!metrics.data) {
    return (
      <div className="panel">
        <SkeletonRows rows={6} />
      </div>
    );
  }

  const m = metrics.data;
  if (m.total_requests === 0) {
    return (
      <div className="panel">
        <EmptyState icon={<Activity className="h-6 w-6" />} title="No requests in this window">
          <p>Send a chat completion through the gateway with one of this project&apos;s API keys:</p>
          <pre className="mono mt-4 overflow-x-auto rounded border border-ink-200 bg-ink-50 p-4 text-left text-ink-800">
            {`curl $AEGIS_URL/v1/chat/completions \\
  -H "Authorization: Bearer $AEGIS_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "gpt-4o-mini",
       "messages": [{"role": "user", "content": "hello"}]}'`}
          </pre>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className={`space-y-6 transition-opacity ${metrics.loading ? 'opacity-60' : ''}`} aria-busy={metrics.loading}>
      <StatStrip metrics={m} />
      <ActionSplit metrics={m} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ProviderBars counts={m.requests_by_provider} total={m.total_requests} />
        <section className="panel p-6" aria-labelledby="tokens-heading">
          <h2 id="tokens-heading" className="text-lg">
            Tokens
          </h2>
          <p className="mt-1 text-sm text-ink-600">
            From the upstream usage block, or estimated at four characters per token when it is missing.
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-6">
            <div>
              <dt className="text-sm text-ink-600">Input</dt>
              <dd className="mt-1 text-2xl font-medium tabular-nums">{formatNumber(m.total_input_tokens)}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-600">Output</dt>
              <dd className="mt-1 text-2xl font-medium tabular-nums">{formatNumber(m.total_output_tokens)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}

function StatStrip({ metrics: m }: { metrics: Metrics }) {
  const stats = [
    { label: 'Blocked', value: formatNumber(m.blocked_requests), swatch: ACTION_MARK.blocked },
    { label: 'Masked', value: formatNumber(m.masked_requests), swatch: ACTION_MARK.masked },
    { label: 'Rate limited', value: formatNumber(m.rate_limited_requests), swatch: ACTION_MARK.rate_limited },
    { label: 'p95 latency', value: formatMs(m.p95_latency_ms), note: `avg ${formatMs(m.avg_latency_ms)}` },
  ];
  return (
    <section className="panel grid grid-cols-2 md:grid-cols-[1.4fr_repeat(4,1fr)]" aria-label="Summary">
      <div className="col-span-2 border-b border-ink-200 p-6 md:col-span-1 md:border-b-0 md:border-r">
        <p className="text-sm text-ink-600">Requests</p>
        <p className="mt-1 text-4xl font-semibold tabular-nums text-ink-950">{formatNumber(m.total_requests)}</p>
      </div>
      {stats.map((s, i) => (
        <div
          key={s.label}
          className={`p-6 ${i % 2 === 0 ? 'border-r' : ''} ${i < 2 ? 'border-b md:border-b-0' : ''} border-ink-200 md:border-r md:last:border-r-0`}
        >
          <p className="flex items-center gap-2 text-sm text-ink-600">
            {s.swatch && <span aria-hidden className="h-2 w-2 rounded-sm" style={{ background: s.swatch }} />}
            {s.label}
          </p>
          <p className="mt-1 text-2xl font-medium tabular-nums text-ink-950">{s.value}</p>
          {s.note && <p className="mt-1 text-sm text-ink-600">{s.note}</p>}
        </div>
      ))}
    </section>
  );
}

/** One whole (all requests) split by what the gateway did, with the figures listed beside it. */
function ActionSplit({ metrics: m }: { metrics: Metrics }) {
  const known = new Set<string>(ACTION_ORDER);
  const rows: { key: string; label: string; description?: string; count: number }[] = [
    ...ACTION_ORDER.map((action: Action) => ({
      key: action,
      label: ACTION_LABEL[action],
      description: ACTION_DESCRIPTION[action],
      count: m.requests_by_action[action] ?? 0,
    })),
    ...Object.entries(m.requests_by_action)
      .filter(([action]) => !known.has(action))
      .map(([action, count]) => ({ key: action, label: action, count })),
  ];
  const total = m.total_requests;

  return (
    <section className="panel p-6" aria-labelledby="split-heading">
      <h2 id="split-heading" className="text-lg">
        What happened to requests
      </h2>
      <div
        className="mt-6 flex h-3 gap-[2px] overflow-hidden rounded-sm"
        role="img"
        aria-label={rows
          .filter((r) => r.count > 0)
          .map((r) => `${r.label} ${r.count}`)
          .join(', ')}
      >
        {rows
          .filter((r) => r.count > 0)
          .map((r) => (
            <div
              key={r.key}
              title={`${r.label}: ${formatNumber(r.count)} (${formatPercent(r.count, total)})`}
              className="h-full first:rounded-l-sm last:rounded-r-sm"
              style={{
                flexGrow: r.count,
                flexBasis: 0,
                minWidth: 4,
                background: ACTION_MARK[r.key] ?? ACTION_MARK_FALLBACK,
              }}
            />
          ))}
      </div>
      <table className="mt-6 w-full text-left">
        <caption className="sr-only">Requests by action</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Action</th>
            <th scope="col">Requests</th>
            <th scope="col">Share</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-ink-100">
              <th scope="row" className="py-3 pr-4 font-normal">
                <span className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="mt-2 h-2 w-2 shrink-0 rounded-sm"
                    style={{ background: ACTION_MARK[r.key] ?? ACTION_MARK_FALLBACK }}
                  />
                  <span>
                    <span className="block font-medium text-ink-900">{r.label}</span>
                    {r.description && <span className="block text-sm text-ink-600">{r.description}</span>}
                  </span>
                </span>
              </th>
              <td className="py-3 pr-4 text-right font-medium tabular-nums">{formatNumber(r.count)}</td>
              <td className="w-16 py-3 text-right text-sm tabular-nums text-ink-600">
                {formatPercent(r.count, total)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function ProviderBars({ counts, total }: { counts: Record<string, number>; total: number }) {
  const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...rows.map(([, count]) => count));
  return (
    <section className="panel p-6" aria-labelledby="providers-heading">
      <h2 id="providers-heading" className="text-lg">
        By provider
      </h2>
      <p className="mt-1 text-sm text-ink-600">Provider recorded on each audit row.</p>
      <ul className="mt-6 space-y-4">
        {rows.map(([provider, count]) => (
          <li key={provider} title={`${provider}: ${formatNumber(count)} (${formatPercent(count, total)})`}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="mono text-ink-800">{provider}</span>
              <span className="tabular-nums">
                {formatNumber(count)} <span className="text-sm text-ink-600">{formatPercent(count, total)}</span>
              </span>
            </div>
            <div className="mt-2 h-2 rounded-sm bg-ink-100">
              <div className="h-full rounded-sm bg-accent-500" style={{ width: `${(count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
