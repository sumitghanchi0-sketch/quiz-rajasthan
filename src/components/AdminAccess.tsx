import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  AUTH_EVENTS,
  AuthError,
  acceptInvite,
  getUser,
  handleAuthCallback,
  login,
  logout,
  onAuthChange,
  requestPasswordRecovery,
  updateUser,
} from '@netlify/identity';
import { Lock } from 'lucide-react';

type Screen =
  | { kind: 'loading' | 'login' | 'forgot' | 'reset' }
  | { kind: 'invite'; token: string };

const emailLinkParams = ['invite_token', 'recovery_token', 'confirmation_token', 'email_change_token', 'access_token'];
const noAdminAccess = 'This account does not have admin access.';
const sessionError = 'Could not verify admin access. Please try again.';
const resetNotice = 'If an account exists for that email, check your inbox for a password reset link.';
const fieldClass = 'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700';

export function isAdminLocation() {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  return /^\/admin\/?$/.test(window.location.pathname) || emailLinkParams.some((param) => hash.has(param));
}

async function checkAdminSession() {
  const response = await fetch('/.netlify/functions/admin-session', { cache: 'no-store' });
  if (response.status === 204 || response.status === 401 || response.status === 403) return response.status;
  throw new Error(sessionError);
}

export function AdminAccess({ children }: { children: (signOut: () => void) => ReactNode }) {
  const [screen, setScreen] = useState<Screen>({ kind: 'loading' });
  const [admin, setAdmin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthChange((event) => {
      if (event === AUTH_EVENTS.LOGOUT) setAdmin(false);
    });

    async function initialize() {
      let callback;
      try {
        callback = await handleAuthCallback();
      } catch {
        if (!active) return;
        window.history.replaceState(null, '', '/admin');
        setError('This email link is invalid or has expired. Request a new link and try again.');
        setScreen({ kind: 'login' });
        return;
      }

      if (!active) return;
      if (callback) window.history.replaceState(null, '', '/admin');
      if (callback?.type === 'invite') {
        setScreen({ kind: 'invite', token: callback.token });
        return;
      }
      if (callback?.type === 'recovery') {
        setEmail(callback.user.email ?? '');
        setScreen({ kind: 'reset' });
        return;
      }

      try {
        if (await getUser()) {
          const status = await checkAdminSession();
          if (!active) return;
          setAdmin(status === 204);
          if (status === 403) setError(noAdminAccess);
        }
      } catch {
        if (active) setError(sessionError);
      } finally {
        if (active) setScreen({ kind: 'login' });
      }
    }

    void initialize();
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const changeScreen = (kind: 'login' | 'forgot') => {
    setError('');
    setNotice('');
    setScreen({ kind });
  };

  const signOut = async () => {
    setBusy(true);
    setAdmin(false);
    changeScreen('login');
    try {
      await logout();
    } catch {
      setError('Sign out could not be confirmed. Please close this browser on a shared device.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || screen.kind === 'loading') return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = String(fields.get('password') ?? '');
    const suppliedEmail = String(fields.get('email') ?? '').trim();
    if (suppliedEmail) setEmail(suppliedEmail);
    setError('');
    setNotice('');
    setBusy(true);

    try {
      if (screen.kind === 'forgot') {
        await requestPasswordRecovery(suppliedEmail);
        setNotice(resetNotice);
        return;
      }

      if (screen.kind === 'login') {
        await login(suppliedEmail, password);
        const status = await checkAdminSession();
        if (status === 204) {
          setAdmin(true);
        } else {
          setError(status === 403 ? noAdminAccess : sessionError);
        }
        return;
      }

      if (password !== fields.get('confirm-password')) {
        setError('The passwords do not match.');
        return;
      }
      const user = screen.kind === 'invite'
        ? await acceptInvite(screen.token, password)
        : await updateUser({ password });
      setEmail(user.email ?? '');
      setScreen({ kind: 'login' });
      setNotice(screen.kind === 'invite'
        ? 'Password set. Sign in once your account has been given admin access.'
        : 'Password changed. Sign in with your new password.');
      try {
        await logout();
      } catch {
        setError('Your password was saved, but sign out could not be confirmed.');
      }
    } catch (failure) {
      if (failure instanceof AuthError && failure.status === 429) {
        setError('Too many attempts. Check for an earlier email or try again later.');
      } else if (screen.kind === 'forgot') {
        if (failure instanceof AuthError && failure.status === 404) setNotice(resetNotice);
        else setError('Could not request a reset link. Please try again.');
      } else if (screen.kind === 'login') {
        setError(failure instanceof AuthError && [400, 401, 403, 422].includes(failure.status ?? 0)
          ? 'Could not sign in. Check your email and password and make sure you accepted your invite.'
          : sessionError);
      } else {
        setError('Could not save your password. Try a different password or request a new email link.');
      }
    } finally {
      setBusy(false);
    }
  };

  if (admin && screen.kind === 'login') return children(() => { void signOut(); });

  const settingPassword = screen.kind === 'invite' || screen.kind === 'reset';
  const title = screen.kind === 'forgot' ? 'Reset your password'
    : screen.kind === 'invite' ? 'Accept admin invitation'
    : screen.kind === 'reset' ? 'Choose a new password'
    : 'Admin sign in';
  const description = screen.kind === 'forgot' ? 'Enter the email you use for your admin account.'
    : settingPassword ? 'Choose a password with at least 8 characters.'
    : 'Sign in with your invited account to manage mock tests.';
  const action = screen.kind === 'forgot' ? 'Email me a reset link' : settingPassword ? 'Save password' : 'Sign in';

  return (
    <main className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <section aria-labelledby="admin-access-title" className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="space-y-2">
          <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <Lock className="size-5" aria-hidden="true" />
          </div>
          <h1 id="admin-access-title" className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="text-sm text-slate-600">{description}</p>
        </div>

        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">{notice}</p>}

        {screen.kind === 'loading' ? (
          <p role="status" className="text-sm text-slate-600">Checking your session…</p>
        ) : (
          <form key={screen.kind} onSubmit={handleSubmit}>
            <fieldset disabled={busy} className="space-y-4">
              {!settingPassword && (
                <label className="block space-y-1.5 text-sm font-semibold text-slate-800">
                  <span>Email address</span>
                  <input name="email" type="email" autoComplete="username" defaultValue={email} required className={fieldClass} />
                </label>
              )}
              {screen.kind !== 'forgot' && (
                <label className="block space-y-1.5 text-sm font-semibold text-slate-800">
                  <span>{settingPassword ? 'New password' : 'Password'}</span>
                  <input name="password" type="password" autoComplete={settingPassword ? 'new-password' : 'current-password'} minLength={settingPassword ? 8 : undefined} required className={fieldClass} />
                </label>
              )}
              {settingPassword && (
                <label className="block space-y-1.5 text-sm font-semibold text-slate-800">
                  <span>Confirm password</span>
                  <input name="confirm-password" type="password" autoComplete="new-password" minLength={8} required className={fieldClass} />
                </label>
              )}
              <button type="submit" className="min-h-11 w-full cursor-pointer rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60">
                {busy ? 'Please wait…' : action}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (screen.kind === 'reset') void signOut();
                  else changeScreen(screen.kind === 'login' ? 'forgot' : 'login');
                }}
                className="mx-auto block min-h-9 cursor-pointer text-sm font-semibold text-blue-700 hover:underline"
              >
                {screen.kind === 'login' ? 'Forgot password?' : 'Back to sign in'}
              </button>
            </fieldset>
          </form>
        )}
      </section>
    </main>
  );
}
