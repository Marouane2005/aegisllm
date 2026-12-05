import { FolderKanban, Plus } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { EmptyState, ErrorState, Field, InlineError, PageHeader, SkeletonRows } from '../components/ui';
import { useProjects } from '../hooks/useProjects';
import { errorMessage } from '../lib/errors';
import { formatDate } from '../lib/format';

export default function Projects() {
  const projects = useProjects();
  const [creating, setCreating] = useState(false);

  const list = projects.data ?? [];

  return (
    <>
      <PageHeader
        title="Projects"
        description="Each project has its own API keys, upstream provider keys, payload retention and audit log."
        actions={
          !creating && (
            <button type="button" className="btn-primary" onClick={() => setCreating(true)}>
              <Plus aria-hidden className="h-4 w-4" />
              New project
            </button>
          )
        }
      />

      {creating && (
        <CreateProject
          onCancel={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            void projects.reload();
          }}
        />
      )}

      <div className="panel overflow-hidden">
        {projects.loading && !projects.data ? (
          <SkeletonRows rows={3} />
        ) : projects.error ? (
          <ErrorState error={projects.error} onRetry={projects.reload} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-6 w-6" />}
            title="No projects yet"
            action={
              !creating && (
                <button type="button" className="btn-primary" onClick={() => setCreating(true)}>
                  <Plus aria-hidden className="h-4 w-4" />
                  New project
                </button>
              )
            }
          >
            Create one, add an upstream provider key, then issue an API key for your application.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col" className="hidden sm:table-cell">
                    Payload retention
                  </th>
                  <th scope="col" className="hidden md:table-cell">
                    Created
                  </th>
                  <th scope="col">
                    <span className="sr-only">Manage</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((project) => (
                  <tr key={project.id}>
                    <td className="font-medium">
                      <Link to={`/projects/${project.id}/api-keys`} className="hover:text-accent-700 hover:underline">
                        {project.name}
                      </Link>
                    </td>
                    <td className="hidden tabular-nums text-ink-700 sm:table-cell">{project.retention_days} days</td>
                    <td className="hidden text-ink-700 md:table-cell">{formatDate(project.created_at)}</td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1 whitespace-nowrap">
                        <Link to={`/projects/${project.id}/api-keys`} className="btn-ghost px-3">
                          API keys
                        </Link>
                        <Link to={`/projects/${project.id}/providers`} className="btn-ghost px-3">
                          Providers
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

function CreateProject({ onCancel, onCreated }: { onCancel: () => void; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [retention, setRetention] = useState('30');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const days = Number(retention);
  const retentionError =
    retention && (!Number.isInteger(days) || days < 1 || days > 365) ? 'Enter 1 to 365 days.' : null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (retentionError) return;
    setSaving(true);
    setError(null);
    try {
      await api.post('/admin/projects', { name: name.trim(), retention_days: days });
      onCreated();
    } catch (err) {
      setError(errorMessage(err, 'Could not create the project.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="panel mb-6 p-6" aria-labelledby="new-project-heading">
      <h2 id="new-project-heading" className="text-lg">
        New project
      </h2>
      <form onSubmit={submit} className="mt-6 grid gap-6 md:grid-cols-2">
        <Field label="Name">
          {(props) => (
            <input
              {...props}
              className="control"
              required
              maxLength={100}
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </Field>
        <Field
          label="Payload retention (days)"
          hint="Request and response bodies older than this are deleted. The audit row stays."
          error={retentionError}
        >
          {(props) => (
            <input
              {...props}
              className="control"
              type="number"
              inputMode="numeric"
              min={1}
              max={365}
              required
              value={retention}
              onChange={(e) => setRetention(e.target.value)}
            />
          )}
        </Field>
        <div className="space-y-4 md:col-span-2">
          <InlineError message={error} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary" disabled={saving || !name.trim() || !!retentionError}>
              {saving ? 'Creating…' : 'Create project'}
            </button>
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
