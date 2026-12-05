import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { Field, InlineError } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../lib/errors';

const PIPELINE = [
  ['Authenticate', 'The project API key is checked and the per-key rate limit applied.'],
  ['Screen', 'Message text is scored for prompt injection. A match is refused with 403.'],
  ['Mask', 'Emails, phone numbers, cards, IBANs, national ids and keys are masked before the call leaves.'],
  ['Record', 'Every call with a valid key gets an audit row, including blocked and rate-limited ones.'],
];

export default function Login() {
  const { login, register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const isRegister = mode === 'register';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isRegister) await register(email, password);
      else await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(errorMessage(err, isRegister ? 'Could not create the account.' : 'Could not sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = () => {
    setMode(isRegister ? 'login' : 'register');
    setError(null);
  };

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <main className="flex flex-col justify-center bg-white px-6 py-12 md:px-16">
        <div className="mx-auto w-full max-w-sm">
          <Logo size="lg" />
          <h1 className="mt-12 text-2xl">{isRegister ? 'Create the first account' : 'Sign in to the dashboard'}</h1>
          <p className="mt-2 text-ink-600">
            {isRegister
              ? 'Registration can be turned off with ALLOW_REGISTRATION=false once this account exists.'
              : 'Manage projects, keys and providers, and review what the gateway did.'}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-6">
            <Field label="Email">
              {(props) => (
                <input
                  {...props}
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="control"
                />
              )}
            </Field>
            <Field label="Password" hint={isRegister ? 'At least 8 characters.' : undefined}>
              {(props) => (
                <input
                  {...props}
                  type="password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  required
                  minLength={isRegister ? 8 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="control"
                />
              )}
            </Field>

            <InlineError message={error} />

            <button type="submit" className="btn-primary w-full" disabled={submitting}>
              {submitting
                ? isRegister
                  ? 'Creating account…'
                  : 'Signing in…'
                : isRegister
                  ? 'Create account'
                  : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-sm text-ink-600">
            {isRegister ? 'Already have an account?' : 'First time running this instance?'}{' '}
            <button
              type="button"
              onClick={switchMode}
              className="font-medium text-accent-700 underline-offset-4 hover:underline"
            >
              {isRegister ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        </div>
      </main>

      <aside className="hidden flex-col justify-center border-l border-ink-200 bg-ink-50 px-16 py-12 md:flex">
        <div className="max-w-md">
          <h2 className="text-sm font-medium uppercase tracking-wide text-ink-600">
            On every /v1/chat/completions call
          </h2>
          <ol className="mt-6 space-y-6">
            {PIPELINE.map(([step, text], index) => (
              <li key={step} className="grid grid-cols-[32px_1fr] gap-3">
                <span className="mono pt-px text-ink-500">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <p className="font-medium text-ink-900">{step}</p>
                  <p className="mt-1 text-ink-600">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <pre className="mono mt-12 overflow-x-auto rounded-lg border border-ink-200 bg-white p-4 text-ink-700">
            {'client → AegisLLM → upstream\n          │\n          └─ Postgres audit log'}
          </pre>
        </div>
      </aside>
    </div>
  );
}
