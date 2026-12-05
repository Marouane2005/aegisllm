import { Check, Copy, KeyRound, Plus } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/client';
import type { ApiKey } from '../api/types';
import ProjectHeader from '../components/ProjectHeader';
import { EmptyState, ErrorState, Field, InlineError, SkeletonRows, StatusBadge } from '../components/ui';
import { useResource } from '../hooks/useResource';
import { errorMessage } from '../lib/errors';
import { formatDate, formatDateTime } from '../lib/format';

export default function ApiKeys() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const keys = useResource(
    async () => (await api.get<ApiKey[]>(`/admin/projects/${projectId}/api-keys`)).data,
    [projectId],
  );
  const [creating, setCreating] = useState(false);
  const [issued, setIssued] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);

  const revoke = async (key: ApiKey) => {
    if (!window.confirm(`Revoke "${key.name}"? Applications using it will get 401 immediately.`)) return;
    setRevoking(key.id);
    setActionError(null);
    try {
      await api.delete(`/admin/projects/${projectId}/api-keys/${key.id}`);
      await keys.reload();
    } catch (err) {
      setActionError(errorMessage(err, 'Could not revoke the key.'));
    } finally {
      setRevoking(null);
    }
  };

  const newKeyButton = (
    <button type="button" className="btn-primary" onClick={() => setCreating(true)}>
      <Plus aria-hidden className="h-4 w-4" />
      New API key
    </button>
  );

  const list = keys.data ?? [];

  return (
    <>
      <ProjectHeader projectId={projectId} actions={!creating && newKeyButton} />

      {issued && <IssuedKey value={issued} onDismiss={() => setIssued(null)} />}

      {creating && (
        <CreateKey
          projectId={projectId}
          onCancel={() => setCreating(false)}
          onCreated={(raw) => {
            setCreating(false);
            setIssued(raw);
            void keys.reload();
          }}
        />
      )}

      {actionError && (
        <div className="mb-4">
          <InlineError message={actionError} />
        </div>
      )}

      <div className="panel overflow-hidden">
        {keys.loading && !keys.data ? (
          <SkeletonRows rows={3} />
        ) : keys.error ? (
          <ErrorState error={keys.error} onRetry={keys.reload} />
        ) : list.length === 0 ? (
          <EmptyState icon={<KeyRound className="h-6 w-6" />} title="No API keys" action={!creating && newKeyButton}>
            Applications call <code className="mono">/v1/chat/completions</code> with a project API key as the bearer
            token. The key is shown once, when it is created.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col" className="hidden sm:table-cell">
                    Prefix
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col" className="hidden lg:table-cell">
                    Created
                  </th>
                  <th scope="col" className="hidden md:table-cell">
                    Last used
                  </th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((key) => (
                  <tr key={key.id} className={key.is_active ? '' : 'text-ink-600'}>
                    <td className="font-medium">{key.name}</td>
                    <td className="mono hidden text-ink-700 sm:table-cell">{key.key_prefix}</td>
                    <td>
                      <StatusBadge active={key.is_active} off="Revoked" />
                    </td>
                    <td className="hidden whitespace-nowrap text-ink-700 lg:table-cell">
                      {formatDate(key.created_at)}
                    </td>
                    <td className="hidden text-ink-700 md:table-cell">
                      {key.last_used_at ? formatDateTime(key.last_used_at) : 'Never'}
                    </td>
                    <td className="text-right">
                      {key.is_active && (
                        <button
                          type="button"
                          className="btn-danger-ghost px-3"
                          onClick={() => revoke(key)}
                          disabled={revoking === key.id}
                          aria-label={`Revoke ${key.name}`}
                        >
                          {revoking === key.id ? 'Revoking…' : 'Revoke'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="mt-4 text-sm text-ink-600">Last used is updated at most every 10 minutes per key.</p>
    </>
  );
}

function CreateKey({
  projectId,
  onCancel,
  onCreated,
}: {
  projectId: string;
  onCancel: () => void;
  onCreated: (raw: string) => void;
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await api.post<{ key: string }>(`/admin/projects/${projectId}/api-keys`, { name: name.trim() });
      onCreated(res.data.key);
    } catch (err) {
      setError(errorMessage(err, 'Could not create the key.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="panel mb-6 p-6" aria-labelledby="new-key-heading">
      <h2 id="new-key-heading" className="text-lg">
        New API key
      </h2>
      <form onSubmit={submit} className="mt-6 max-w-md space-y-6">
        <Field label="Name" hint="Where the key is used, for example “billing-service prod”.">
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
        <InlineError message={error} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn-primary" disabled={saving || !name.trim()}>
            {saving ? 'Creating…' : 'Create key'}
          </button>
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

function IssuedKey({ value, onDismiss }: { value: string; onDismiss: () => void }) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setCopyFailed(false);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <section
      className="mb-6 rounded-lg border border-warning-200 bg-warning-50 p-6"
      aria-labelledby="issued-heading"
      role="status"
    >
      <h2 id="issued-heading" className="text-lg text-warning-800">
        Copy this key now. It will not be shown again.
      </h2>
      <p className="mt-1 text-warning-800">
        Only a SHA-256 hash is stored. Send it as <code className="mono">Authorization: Bearer …</code>.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="issued-key" className="sr-only">
          New API key
        </label>
        <input
          id="issued-key"
          readOnly
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          className="control mono min-w-0 flex-1"
        />
        <button type="button" className="btn-primary" onClick={copy}>
          {copied ? <Check aria-hidden className="h-4 w-4" /> : <Copy aria-hidden className="h-4 w-4" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {copyFailed && <p className="field-error">Clipboard access was refused. Select the key and copy it manually.</p>}
      <button
        type="button"
        className="btn-ghost mt-4 px-3 text-warning-800 hover:bg-warning-200/40"
        onClick={onDismiss}
      >
        I have stored it
      </button>
    </section>
  );
}
