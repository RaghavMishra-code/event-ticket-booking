import { useState, type FormEvent } from 'react';
import type { User } from '../types';

interface AuthModalProps {
  initialNotice?: string;
  onClose: () => void;
  onSuccess: (token: string, user: User) => void;
}

export function AuthModal({ initialNotice, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login' ? { email, password } : { name, email, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Authentication failed. Please try again.');
        return;
      }

      onSuccess(data.token, data.user);
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="auth-modal-title">
            {mode === 'login' ? 'Sign In to EventBook' : 'Create Your Account'}
          </h2>
          <button
            type="button"
            className="close-btn"
            aria-label="Close modal"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {initialNotice && !error && (
          <p className="modal-notice">{initialNotice}</p>
        )}

        {error && <p className="status-banner error">{error}</p>}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="control-group">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Riya Sharma"
              />
            </div>
          )}

          <div className="control-group">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="control-group">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Log In'
              : 'Create Account'}
          </button>
        </form>

        <div className="modal-footer">
          {mode === 'login' ? (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Need an account? Register
            </button>
          ) : (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Already have an account? Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}