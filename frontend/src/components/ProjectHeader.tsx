import { ChevronRight } from 'lucide-react';
import { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import api from '../api/client';
import type { Project } from '../api/types';
import { useResource } from '../hooks/useResource';

/** Breadcrumb, title and tabs shared by the per-project pages. */
export default function ProjectHeader({ projectId, actions }: { projectId: string; actions?: ReactNode }) {
  const project = useResource(async () => (await api.get<Project>(`/admin/projects/${projectId}`)).data, [projectId]);
  const name = project.data?.name ?? (project.error ? 'Unknown project' : '…');

  const tab = ({ isActive }: { isActive: boolean }) =>
    `-mb-px inline-flex min-h-touch items-center border-b-2 px-1 text-sm font-medium transition-colors md:min-h-0 md:py-3 ${
      isActive ? 'border-accent-600 text-ink-950' : 'border-transparent text-ink-600 hover:text-ink-900'
    }`;

  return (
    <header className="mb-8">
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-sm text-ink-600">
        <Link to="/projects" className="hover:text-ink-900 hover:underline">
          Projects
        </Link>
        <ChevronRight aria-hidden className="h-4 w-4" />
        <span className="truncate text-ink-800" aria-current="page">
          {name}
        </span>
      </nav>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-2xl md:text-3xl">{name}</h1>
          {project.data && (
            <p className="mt-2 text-ink-600">Payload bodies are kept for {project.data.retention_days} days.</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      <nav aria-label="Project sections" className="mt-6 flex gap-6 border-b border-ink-200">
        <NavLink to={`/projects/${projectId}/api-keys`} className={tab}>
          API keys
        </NavLink>
        <NavLink to={`/projects/${projectId}/providers`} className={tab}>
          Upstream providers
        </NavLink>
      </nav>
    </header>
  );
}
