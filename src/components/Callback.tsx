import { useEffect, useState } from 'react';
import { exchangeCodeForToken } from '../api/strava';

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

    // Remove the code from the URL immediately so StrictMode's double-invoke
    // doesn't attempt to exchange the same (now consumed) code twice.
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
      <div style={{ padding: '2rem', fontFamily: 'monospace' }}>
        <h2>Auth Error</h2>
        <pre style={{ color: 'red' }}>{error}</pre>
        <button onClick={() => { localStorage.removeItem('strava_token'); window.location.href = '/'; }}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', fontFamily: 'monospace' }}>
      <p>Exchanging token...</p>
    </div>
  );
}
