import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import AuthCard from '../components/AuthCard.jsx';

const MIN = 10;

// Used for both the invite link (kind="invite") and the reset link (kind="reset").
export default function SetPassword({ kind }) {
  const { setPassword } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [password, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const title = kind === 'invite' ? 'Welcome! Set your password' : 'Choose a new password';

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (password.length < MIN) return setError(`Password must be at least ${MIN} characters.`);
    if (password !== confirm) return setError("The passwords don't match.");
    setBusy(true);
    try {
      await setPassword(kind, token, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthCard title={title}>
        <div className="form">
          <p>This link is incomplete. Please open the link from your email again.</p>
          <Link to="/forgot-password" className="form-link">Request a new link</Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={title}>
      <form onSubmit={submit} className="form">
        <label className="field">
          <span>New password</span>
          <input type="password" autoComplete="new-password" required minLength={MIN}
            value={password} onChange={(e) => setPw(e.target.value)} />
          <small className="muted">At least {MIN} characters.</small>
        </label>
        <label className="field">
          <span>Confirm password</span>
          <input type="password" autoComplete="new-password" required value={confirm}
            onChange={(e) => setConfirm(e.target.value)} />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}{' '}
            {error.includes('expired') && <Link to="/forgot-password">Request a new link</Link>}
          </p>
        )}
        <button className="btn btn--brand btn--block" disabled={busy}>
          {busy ? 'Saving…' : 'Save password and sign in'}
        </button>
      </form>
    </AuthCard>
  );
}
