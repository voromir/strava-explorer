import { useEffect, useState } from 'react';
import { exchangeCodeForToken } from '../api/strava';
import '../strava.css';

interface Props {
  onSuccess: () => void;
}

export default function Callback({ onSuccess }: Props) {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const errorParam = params.get('error');

    if (errorParam) {
      setError(`Strava returned an error: ${errorParam}`);
      return;
    }

    if (!code) {
      setError('No authorization code received.');
      return;
    }

    // Remove code from URL immediately to prevent StrictMode double-invoke
    // from attempting to exchange the already-consumed code.
    window.history.replaceState({}, '', '/');

    exchangeCodeForToken(code)
      .then((token) => {
        localStorage.setItem('strava_token', JSON.stringify(token));
        onSuccess();
      })
      .catch((err) => setError(err.message));
  }, [onSuccess]);

  if (error) {
    return (
      <div className="callback-page">
        <div className="error-card">
          <h2>Authentication failed</h2>
          <pre>{error}</pre>
          <button
            className="btn-strava"
            onClick={() => {
              localStorage.removeItem('strava_token');
              window.location.href = '/';
            }}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="callback-page">
      <div className="spinner" />
      <p style={{ color: 'var(--text-muted)' }}>Connecting to Strava…</p>
    </div>
  );
}
