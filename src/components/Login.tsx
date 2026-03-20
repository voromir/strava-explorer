import '../strava.css';

function StravaIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M10.605 0 5.58 9.602h3.308L10.605 6.2l1.717 3.402h3.308z" />
      <path d="m15.394 9.602-1.717 3.402 1.717 3.4 1.716-3.4z" opacity=".6" />
    </svg>
  );
}

export default function Login() {
  function handleLogin() {
    const params = new URLSearchParams({
      client_id: import.meta.env.VITE_STRAVA_CLIENT_ID,
      response_type: 'code',
      redirect_uri: import.meta.env.VITE_STRAVA_REDIRECT_URI,
      approval_prompt: 'force',
      scope: 'read,activity:read_all,profile:read_all',
    });
    window.location.href = `https://www.strava.com/oauth/authorize?${params}`;
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <StravaIcon />
        </div>
        <h1>Strava Explorer</h1>
        <p>Connect your Strava account to explore your training data — activities, stats, and more.</p>
        <button className="btn-strava" onClick={handleLogin}>
          <StravaIcon />
          Connect with Strava
        </button>
      </div>
    </div>
  );
}
