import { useState } from 'react';
import Login from './components/Login';
import Callback from './components/Callback';
import Dashboard from './components/Dashboard';
import './App.css';

function isAuthenticated() {
  const stored = localStorage.getItem('strava_token');
  if (!stored) return false;
  try {
    const token = JSON.parse(stored);
    return !!token.access_token;
  } catch {
    return false;
  }
}

export default function App() {
  const [authed, setAuthed] = useState(isAuthenticated);
  const isCallback = window.location.pathname === '/callback';

  function handleLogout() {
    localStorage.removeItem('strava_token');
    setAuthed(false);
  }

  if (isCallback) {
    return <Callback onSuccess={() => setAuthed(true)} />;
  }

  if (authed) {
    return <Dashboard onLogout={handleLogout} />;
  }

  return <Login />;
}
