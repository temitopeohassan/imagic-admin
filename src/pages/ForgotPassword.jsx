import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import AuthCard from '../components/AuthCard.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api('/auth/forgot-password', { method: 'POST', body: { email } });
      setMessage(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Reset your password">
      {message ? (
        <div className="form">
          <p>{message}</p>
          <Link to="/login" className="form-link">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="form">
          <p className="muted">Enter your email and we'll send you a link to choose a new password.</p>
          <label className="field">
            <span>Email</span>
            <input type="email" autoComplete="email" required value={email}
              onChange={(e) => setEmail(e.target.value)} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn--brand btn--block" disabled={busy}>
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
          <Link to="/login" className="form-link">Back to sign in</Link>
        </form>
      )}
    </AuthCard>
  );
}
