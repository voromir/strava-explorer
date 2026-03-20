const BASE_URL = 'https://www.strava.com/api/v3';

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete: Athlete;
}

export interface Athlete {
  id: number;
  firstname: string;
  lastname: string;
  profile: string;
  city: string;
  country: string;
  sex: string;
  premium: boolean;
  created_at: string;
  updated_at: string;
}

export interface AthleteStats {
  recent_run_totals: ActivityTotals;
  recent_ride_totals: ActivityTotals;
  recent_swim_totals: ActivityTotals;
  ytd_run_totals: ActivityTotals;
  ytd_ride_totals: ActivityTotals;
  ytd_swim_totals: ActivityTotals;
  all_run_totals: ActivityTotals;
  all_ride_totals: ActivityTotals;
  all_swim_totals: ActivityTotals;
}

export interface ActivityTotals {
  count: number;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  elevation_gain: number;
}

export interface Activity {
  id: number;
  name: string;
  type: string;
  sport_type: string;
  start_date: string;
  distance: number;
  moving_time: number;
  total_elevation_gain: number;
  average_speed: number;
  max_speed: number;
  average_heartrate?: number;
  max_heartrate?: number;
  kudos_count: number;
  map: { summary_polyline: string };
}

export async function exchangeCodeForToken(code: string): Promise<TokenResponse> {
  const res = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: import.meta.env.VITE_STRAVA_CLIENT_ID,
      client_secret: import.meta.env.VITE_STRAVA_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
    }),
  });
  if (!res.ok) throw new Error(`Token exchange failed: ${res.status}`);
  return res.json();
}

export async function refreshToken(refresh_token: string): Promise<TokenResponse> {
  const res = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: import.meta.env.VITE_STRAVA_CLIENT_ID,
      client_secret: import.meta.env.VITE_STRAVA_CLIENT_SECRET,
      refresh_token,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) throw new Error(`Token refresh failed: ${res.status}`);
  return res.json();
}

async function getValidToken(): Promise<string> {
  const stored = localStorage.getItem('strava_token');
  if (!stored) throw new Error('Not authenticated');

  const token: TokenResponse = JSON.parse(stored);
  const now = Math.floor(Date.now() / 1000);

  if (token.expires_at < now + 300) {
    const refreshed = await refreshToken(token.refresh_token);
    localStorage.setItem('strava_token', JSON.stringify(refreshed));
    return refreshed.access_token;
  }

  return token.access_token;
}

async function apiGet<T>(path: string, params?: Record<string, string | number>): Promise<T> {
  const accessToken = await getValidToken();
  const url = new URL(`${BASE_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  }
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.json();
}

export const getAthlete = () => apiGet<Athlete>('/athlete');
export const getAthleteStats = (athleteId: number) => apiGet<AthleteStats>(`/athletes/${athleteId}/stats`);
export const getActivities = (page = 1, perPage = 30) =>
  apiGet<Activity[]>('/athlete/activities', { page, per_page: perPage });
export const getActivity = (id: number) => apiGet<Activity>(`/activities/${id}`);
