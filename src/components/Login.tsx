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
    <div style={{ padding: '2rem', fontFamily: 'monospace' }}>
      <h1>Strava Data Explorer</h1>
      <p>Log in with your Strava account to explore your data.</p>
      <button onClick={handleLogin} style={{ padding: '0.75rem 1.5rem', fontSize: '1rem', cursor: 'pointer' }}>
        Connect with Strava
      </button>
    </div>
  );
}
