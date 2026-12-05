import { Plus, Server } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/client';
import type { ProviderConfig } from '../api/types';
import ProjectHeader from '../components/ProjectHeader';
import { EmptyState, ErrorState, Field, InlineError, SkeletonRows, StatusBadge } from '../components/ui';
import { useResource } from '../hooks/useResource';
import { errorMessage } from '../lib/errors';
import { formatDate } from '../lib/format';

const PROVIDER_LABEL: Record<string, string> = { openai: 'OpenAI', anthropic: 'Anthropic' };
const DEFAULT_BASE: Record<string, string> = {
  openai: 'https://api.openai.com',
  anthropic: 'https://api.anthropic.com',
};

type Editing = { mode: 'create' } | { mode: 'edit'; config: ProviderConfig };

export default function Providers() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const configs = useResource(
    async () => (await api.get<ProviderConfig[]>(`/admin/projects/${projectId}/providers`)).data,
    [projectId],
  );
  const [editing, setEditing] = useState<Editing | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const list = configs.data ?? [];
  const configured = new Set(list.map((c) => c.provider));
  const canAdd = configured.size < Object.keys(PROVIDER_LABEL).length;

  const toggle = async (config: ProviderConfig) => {
    setToggling(config.id);
    setActionError(null);
    try {
      await api.patch(`/admin/projects/${projectId}/providers/${config.id}`, { is_active: !config.is_active });
      await configs.reload();
    } catch (err) {
      setActionError(errorMessage(err, 'Could not update the provider.'));
    } finally {
      setToggling(null);
    }
  };

  const addButton = canAdd && (
    <button type="button" className="btn-primary" onClick={() => setEditing({ mode: 'create' })}>
      <Plus aria-hidden className="h-4 w-4" />
      Add provider
    </button>
  );

  return (
    <>
      <ProjectHeader projectId={projectId} actions={!editing && addButton} />

      <p className="mb-6 max-w-prose text-ink-600">
        Upstream keys are encrypted with <code className="mono">FERNET_MASTER_KEY</code> and never sent back to the
        dashboard. With no <code className="mono">X-Aegis-Provider</code> header, the oldest active provider is used.
      </p>

      {editing && (
        <ProviderForm
          key={editing.mode === 'edit' ? editing.config.id : 'new'}
          projectId={projectId}
          editing={editing}
          taken={configured}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void configs.reload();
          }}
        />
      )}

      {actionError && (
        <div className="mb-4">
          <InlineError message={actionError} />
        </div>
      )}

      <div className="panel overflow-hidden">
        {configs.loading && !configs.data ? (
          <SkeletonRows rows={2} />
        ) : configs.error ? (
          <ErrorState error={configs.error} onRetry={configs.reload} />
        ) : list.length === 0 ? (
          <EmptyState icon={<Server className="h-6 w-6" />} title="No upstream provider" action={!editing && addButton}>
            Calls to this project are refused with 403 until a provider key is added.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Provider</th>
                  <th scope="col" className="hidden md:table-cell">
                    Base URL
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col" className="hidden lg:table-cell">
                    Added
                  </th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((config) => (
                  <tr key={config.id}>
                    <td>
                      <span className="font-medium">{PROVIDER_LABEL[config.provider] ?? config.provider}</span>
                      {config.provider === 'anthropic' && (
                        <span className="block text-sm text-ink-600">Not yet served on /v1/chat/completions (501)</span>
                      )}
                    </td>
                    <td className="mono hidden break-all text-ink-700 md:table-cell">
                      {config.base_url || (
                        <span className="text-ink-600">
                          {DEFAULT_BASE[config.provider]}
                          <span className="block font-sans text-sm">Default</span>
                        </span>
                      )}
                    </td>
                    <td>
                      <StatusBadge active={config.is_active} />
                    </td>
                    <td className="hidden whitespace-nowrap text-ink-700 lg:table-cell">
                      {formatDate(config.created_at)}
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1 whitespace-nowrap">
                        <button
                          type="button"
                          className="btn-ghost px-3"
                          onClick={() => setEditing({ mode: 'edit', config })}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-ghost px-3"
                          onClick={() => toggle(config)}
                          disabled={toggling === config.id}
                        >
                          {config.is_active ? 'Disable' : 'Enable'}
                        </button>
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

function ProviderForm({
  projectId,
  editing,
  taken,
  onCancel,
  onSaved,
}: {
  projectId: string;
  editing: Editing;
  taken: Set<string>;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const isEdit = editing.mode === 'edit';
  const firstFree = (['openai', 'anthropic'] as const).find((p) => !taken.has(p)) ?? 'openai';
  const [provider, setProvider] = useState<string>(isEdit ? editing.config.provider : firstFree);
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState(isEdit ? (editing.config.base_url ?? '') : '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (isEdit) {
        const payload: Record<string, string | null> = { base_url: baseUrl.trim() || null };
        if (apiKey) payload.api_key = apiKey;
        await api.patch(`/admin/projects/${projectId}/providers/${editing.config.id}`, payload);
      } else {
        await api.post(`/admin/projects/${projectId}/providers`, {
          provider,
          api_key: apiKey,
          base_url: baseUrl.trim() || null,
        });
      }
      onSaved();
    } catch (err) {
      setError(errorMessage(err, 'Could not save the provider.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="panel mb-6 p-6" aria-labelledby="provider-form-heading">
      <h2 id="provider-form-heading" className="text-lg">
        {isEdit ? `Edit ${PROVIDER_LABEL[provider] ?? provider}` : 'Add provider'}
      </h2>
      <form onSubmit={submit} className="mt-6 grid gap-6 md:grid-cols-2">
        <Field
          label="Provider"
          hint={provider === 'anthropic' ? 'Stored, but /v1/chat/completions answers 501 for it today.' : undefined}
        >
          {(props) => (
            <select
              {...props}
              className="control"
              value={provider}
              disabled={isEdit}
              onChange={(e) => setProvider(e.target.value)}
            >
              {Object.entries(PROVIDER_LABEL).map(([value, label]) => (
                <option key={value} value={value} disabled={!isEdit && taken.has(value)}>
                  {label}
                  {!isEdit && taken.has(value) ? ' (already added)' : ''}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="API key" hint={isEdit ? 'Leave blank to keep the stored key.' : undefined}>
          {(props) => (
            <input
              {...props}
              className="control mono"
              type="password"
              autoComplete="off"
              required={!isEdit}
              value={apiKey}
              placeholder={isEdit ? 'Unchanged' : provider === 'anthropic' ? 'sk-ant-…' : 'sk-…'}
              onChange={(e) => setApiKey(e.target.value)}
            />
          )}
        </Field>
        <div className="md:col-span-2">
          <Field
            label="Base URL (optional)"
            hint="The host must be listed in ALLOWED_UPSTREAM_HOSTS; it is checked on every call."
          >
            {(props) => (
              <input
                {...props}
                className="control mono"
                type="url"
                inputMode="url"
                maxLength={255}
                value={baseUrl}
                placeholder={DEFAULT_BASE[provider]}
                onChange={(e) => setBaseUrl(e.target.value)}
              />
            )}
          </Field>
        </div>
        <div className="space-y-4 md:col-span-2">
          <InlineError message={error} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary" disabled={saving || (!isEdit && !apiKey)}>
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add provider'}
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
