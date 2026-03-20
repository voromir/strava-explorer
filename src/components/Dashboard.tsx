import { useEffect, useState } from 'react';
import { getAthlete, getAthleteStats, getActivities } from '../api/strava';
import type { Athlete, AthleteStats, Activity } from '../api/strava';

function metersToKm(m: number) { return (m / 1000).toFixed(1); }
function secondsToHMS(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

interface Props {
  onLogout: () => void;
}

export default function Dashboard({ onLogout }: Props) {
  const [athlete, setAthlete] = useState<Athlete | null>(null);
  const [stats, setStats] = useState<AthleteStats | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const a = await getAthlete();
        setAthlete(a);
        const [s, acts] = await Promise.all([
          getAthleteStats(a.id),
          getActivities(1, 20),
        ]);
        setStats(s);
        setActivities(acts);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div style={{ padding: '2rem', fontFamily: 'monospace' }}>Loading...</div>;
  if (error) return (
    <div style={{ padding: '2rem', fontFamily: 'monospace' }}>
      <pre style={{ color: 'red' }}>{error}</pre>
      <button onClick={onLogout}>Logout</button>
    </div>
  );

  return (
    <div style={{ padding: '2rem', fontFamily: 'monospace', maxWidth: '900px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Strava Data Explorer</h1>
        <button onClick={onLogout}>Logout</button>
      </div>

      {athlete && (
        <section>
          <h2>Athlete</h2>
          <table border={1} cellPadding={6} style={{ borderCollapse: 'collapse' }}>
            <tbody>
              <tr><td>Name</td><td>{athlete.firstname} {athlete.lastname}</td></tr>
              <tr><td>Location</td><td>{athlete.city}, {athlete.country}</td></tr>
              <tr><td>Sex</td><td>{athlete.sex}</td></tr>
              <tr><td>Premium</td><td>{athlete.premium ? 'Yes' : 'No'}</td></tr>
              <tr><td>Member since</td><td>{new Date(athlete.created_at).toLocaleDateString()}</td></tr>
            </tbody>
          </table>
        </section>
      )}

      {stats && (
        <section style={{ marginTop: '2rem' }}>
          <h2>Stats</h2>
          <table border={1} cellPadding={6} style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>Metric</th>
                <th>Recent runs</th>
                <th>Recent rides</th>
                <th>YTD runs</th>
                <th>YTD rides</th>
                <th>All-time runs</th>
                <th>All-time rides</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Activities</td>
                <td>{stats.recent_run_totals.count}</td>
                <td>{stats.recent_ride_totals.count}</td>
                <td>{stats.ytd_run_totals.count}</td>
                <td>{stats.ytd_ride_totals.count}</td>
                <td>{stats.all_run_totals.count}</td>
                <td>{stats.all_ride_totals.count}</td>
              </tr>
              <tr>
                <td>Distance (km)</td>
                <td>{metersToKm(stats.recent_run_totals.distance)}</td>
                <td>{metersToKm(stats.recent_ride_totals.distance)}</td>
                <td>{metersToKm(stats.ytd_run_totals.distance)}</td>
                <td>{metersToKm(stats.ytd_ride_totals.distance)}</td>
                <td>{metersToKm(stats.all_run_totals.distance)}</td>
                <td>{metersToKm(stats.all_ride_totals.distance)}</td>
              </tr>
              <tr>
                <td>Moving time</td>
                <td>{secondsToHMS(stats.recent_run_totals.moving_time)}</td>
                <td>{secondsToHMS(stats.recent_ride_totals.moving_time)}</td>
                <td>{secondsToHMS(stats.ytd_run_totals.moving_time)}</td>
                <td>{secondsToHMS(stats.ytd_ride_totals.moving_time)}</td>
                <td>{secondsToHMS(stats.all_run_totals.moving_time)}</td>
                <td>{secondsToHMS(stats.all_ride_totals.moving_time)}</td>
              </tr>
              <tr>
                <td>Elevation (m)</td>
                <td>{stats.recent_run_totals.elevation_gain.toFixed(0)}</td>
                <td>{stats.recent_ride_totals.elevation_gain.toFixed(0)}</td>
                <td>{stats.ytd_run_totals.elevation_gain.toFixed(0)}</td>
                <td>{stats.ytd_ride_totals.elevation_gain.toFixed(0)}</td>
                <td>{stats.all_run_totals.elevation_gain.toFixed(0)}</td>
                <td>{stats.all_ride_totals.elevation_gain.toFixed(0)}</td>
              </tr>
            </tbody>
          </table>
        </section>
      )}

      <section style={{ marginTop: '2rem' }}>
        <h2>Recent Activities (last 20)</h2>
        <table border={1} cellPadding={6} style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr>
              <th>Date</th>
              <th>Name</th>
              <th>Type</th>
              <th>Distance (km)</th>
              <th>Moving time</th>
              <th>Elevation (m)</th>
              <th>Avg speed (km/h)</th>
              <th>Avg HR</th>
              <th>Kudos</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((a) => (
              <tr key={a.id}>
                <td>{new Date(a.start_date).toLocaleDateString()}</td>
                <td>{a.name}</td>
                <td>{a.sport_type}</td>
                <td>{metersToKm(a.distance)}</td>
                <td>{secondsToHMS(a.moving_time)}</td>
                <td>{a.total_elevation_gain.toFixed(0)}</td>
                <td>{(a.average_speed * 3.6).toFixed(1)}</td>
                <td>{a.average_heartrate?.toFixed(0) ?? '-'}</td>
                <td>{a.kudos_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
