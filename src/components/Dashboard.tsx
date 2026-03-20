import { useEffect, useState, useCallback } from 'react';
import { getAthlete, getAthleteStats, getActivities } from '../api/strava';
import type { Athlete, AthleteStats, Activity } from '../api/strava';
import '../strava.css';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function km(m: number) { return (m / 1000).toFixed(1); }
function hms(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
function pace(distM: number, timeS: number) {
  if (!distM) return '—';
  const secPerKm = timeS / (distM / 1000);
  const m = Math.floor(secPerKm / 60);
  const s = Math.floor(secPerKm % 60);
  return `${m}:${String(s).padStart(2, '0')}/km`;
}
function speed(distM: number, timeS: number) {
  if (!distM || !timeS) return '—';
  return `${((distM / timeS) * 3.6).toFixed(1)} km/h`;
}
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

const SPORT_META: Record<string, { icon: string; label: string; showPace: boolean }> = {
  Run:            { icon: '🏃', label: 'Run',        showPace: true  },
  TrailRun:       { icon: '🏃', label: 'Trail Run',  showPace: true  },
  VirtualRun:     { icon: '🏃', label: 'Virtual Run',showPace: true  },
  Ride:           { icon: '🚴', label: 'Ride',       showPace: false },
  VirtualRide:    { icon: '🚴', label: 'Virtual Ride',showPace: false },
  MountainBikeRide:{ icon: '🚵', label: 'MTB',       showPace: false },
  GravelRide:     { icon: '🚴', label: 'Gravel',     showPace: false },
  Swim:           { icon: '🏊', label: 'Swim',       showPace: true  },
  Walk:           { icon: '🚶', label: 'Walk',       showPace: true  },
  Hike:           { icon: '🥾', label: 'Hike',       showPace: true  },
  AlpineSki:      { icon: '⛷️', label: 'Ski',        showPace: false },
  NordicSki:      { icon: '⛷️', label: 'Nordic Ski', showPace: false },
  WeightTraining: { icon: '🏋️', label: 'Weights',    showPace: false },
  Yoga:           { icon: '🧘', label: 'Yoga',       showPace: false },
  Workout:        { icon: '💪', label: 'Workout',    showPace: false },
};

function sportMeta(type: string) {
  return SPORT_META[type] ?? { icon: '🏅', label: type, showPace: false };
}

const FILTERS = ['All', 'Run', 'Ride', 'Swim', 'Walk', 'Other'] as const;
type Filter = typeof FILTERS[number];

function matchesFilter(a: Activity, f: Filter) {
  if (f === 'All') return true;
  if (f === 'Run') return ['Run', 'TrailRun', 'VirtualRun'].includes(a.sport_type);
  if (f === 'Ride') return ['Ride', 'VirtualRide', 'MountainBikeRide', 'GravelRide'].includes(a.sport_type);
  if (f === 'Swim') return a.sport_type === 'Swim';
  if (f === 'Walk') return ['Walk', 'Hike'].includes(a.sport_type);
  return !['Run','TrailRun','VirtualRun','Ride','VirtualRide','MountainBikeRide','GravelRide','Swim','Walk','Hike'].includes(a.sport_type);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StravaWordmark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M10.605 0 5.58 9.602h3.308L10.605 6.2l1.717 3.402h3.308z" />
      <path d="m15.394 9.602-1.717 3.402 1.717 3.4 1.716-3.4z" opacity=".6" />
    </svg>
  );
}

interface StatCardProps {
  icon: string;
  label: string;
  recent: { count: number; distance: number; moving_time: number };
  ytd: { count: number; distance: number; moving_time: number };
  allTime: { count: number; distance: number; moving_time: number };
}

function StatCard({ icon, label, recent, ytd, allTime }: StatCardProps) {
  const rows = [
    { label: 'Recent', data: recent },
    { label: 'This year', data: ytd },
    { label: 'All-time', data: allTime },
  ];
  return (
    <div className="stat-card">
      <div className="stat-card-header">
        <span className="stat-sport-icon">{icon}</span>
        <span className="stat-sport-label">{label}</span>
      </div>
      <div className="stat-row-header">
        <span></span>
        <span>Activities</span>
        <span>Distance</span>
        <span>Time</span>
      </div>
      <div className="stat-rows">
        {rows.map((r) => (
          <div className="stat-row" key={r.label}>
            <span className="stat-row-label">{r.label}</span>
            <div className="stat-cell">
              <div className="stat-cell-value">{r.data.count}</div>
            </div>
            <div className="stat-cell">
              <div className="stat-cell-value">{km(r.data.distance)}</div>
              <div className="stat-cell-unit">km</div>
            </div>
            <div className="stat-cell">
              <div className="stat-cell-value">{hms(r.data.moving_time)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ActivityRow({ a }: { a: Activity }) {
  const meta = sportMeta(a.sport_type);
  return (
    <div className="activity-row">
      <div className="activity-icon">{meta.icon}</div>
      <div className="activity-main">
        <div className="activity-name">{a.name}</div>
        <div className="activity-date">{meta.label} · {formatDate(a.start_date)}</div>
      </div>
      <div className="activity-metrics">
        {a.distance > 0 && (
          <div className="metric">
            <span className="metric-value">{km(a.distance)}</span>
            <span className="metric-label">km</span>
          </div>
        )}
        <div className="metric">
          <span className="metric-value">{hms(a.moving_time)}</span>
          <span className="metric-label">time</span>
        </div>
        {a.distance > 0 && (
          <div className="metric">
            <span className="metric-value">
              {meta.showPace ? pace(a.distance, a.moving_time) : speed(a.distance, a.moving_time)}
            </span>
            <span className="metric-label">{meta.showPace ? 'pace' : 'speed'}</span>
          </div>
        )}
        {a.total_elevation_gain > 0 && (
          <div className="metric">
            <span className="metric-value">{a.total_elevation_gain.toFixed(0)}</span>
            <span className="metric-label">m elev.</span>
          </div>
        )}
        {a.average_heartrate && (
          <div className="metric">
            <span className="metric-value">{a.average_heartrate.toFixed(0)}</span>
            <span className="metric-label">avg HR</span>
          </div>
        )}
        {a.kudos_count > 0 && (
          <div className="kudos-badge">
            <span>👏</span>
            <span>{a.kudos_count}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

const PER_PAGE = 20;

interface Props {
  onLogout: () => void;
}

export default function Dashboard({ onLogout }: Props) {
  const [athlete, setAthlete] = useState<Athlete | null>(null);
  const [stats, setStats] = useState<AthleteStats | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filter, setFilter] = useState<Filter>('All');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      try {
        const a = await getAthlete();
        setAthlete(a);
        const [s, acts] = await Promise.all([
          getAthleteStats(a.id),
          getActivities(1, PER_PAGE),
        ]);
        setStats(s);
        setActivities(acts);
        setHasMore(acts.length === PER_PAGE);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    try {
      const next = await getActivities(page + 1, PER_PAGE);
      setActivities((prev) => [...prev, ...next]);
      setPage((p) => p + 1);
      setHasMore(next.length === PER_PAGE);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingMore(false);
    }
  }, [page]);

  const filtered = activities.filter((a) => matchesFilter(a, filter));

  if (loading) {
    return (
      <div className="callback-page">
        <div className="spinner" />
        <p style={{ color: 'var(--text-muted)' }}>Loading your data…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="callback-page">
        <div className="error-card">
          <h2>Something went wrong</h2>
          <pre>{error}</pre>
          <button className="btn-strava" onClick={onLogout}>Logout</button>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-brand">
          <StravaWordmark />
          Strava Explorer
        </div>
        <div className="header-user">
          {athlete && (
            <>
              {athlete.profile && (
                <img className="header-avatar" src={athlete.profile} alt={athlete.firstname} />
              )}
              <span className="header-name">{athlete.firstname} {athlete.lastname}</span>
            </>
          )}
          <button className="btn-logout" onClick={onLogout}>Logout</button>
        </div>
      </header>

      <div className="dashboard-content">
        {/* Profile strip */}
        {athlete && (
          <div className="profile-strip">
            {athlete.profile && (
              <img className="profile-avatar-lg" src={athlete.profile} alt={athlete.firstname} />
            )}
            <div className="profile-info">
              <h2>{athlete.firstname} {athlete.lastname}</h2>
              <p>
                {[athlete.city, athlete.country].filter(Boolean).join(', ')}
                {athlete.premium ? ' · Summit member' : ''}
              </p>
            </div>
          </div>
        )}

        {/* Stats */}
        {stats && (
          <>
            <div className="section-title">Stats</div>
            <div className="stats-grid">
              <StatCard
                icon="🏃" label="Running"
                recent={stats.recent_run_totals}
                ytd={stats.ytd_run_totals}
                allTime={stats.all_run_totals}
              />
              <StatCard
                icon="🚴" label="Cycling"
                recent={stats.recent_ride_totals}
                ytd={stats.ytd_ride_totals}
                allTime={stats.all_ride_totals}
              />
              <StatCard
                icon="🏊" label="Swimming"
                recent={stats.recent_swim_totals}
                ytd={stats.ytd_swim_totals}
                allTime={stats.all_swim_totals}
              />
            </div>
          </>
        )}

        {/* Activities */}
        <div className="activities-header">
          <div className="section-title" style={{ marginBottom: 0 }}>Activities</div>
          <div className="filter-tabs">
            {FILTERS.map((f) => (
              <button
                key={f}
                className={`filter-tab${filter === f ? ' active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="activities-list">
          {filtered.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', padding: '1rem 0' }}>No activities found for this filter.</p>
          ) : (
            filtered.map((a) => <ActivityRow key={a.id} a={a} />)
          )}
        </div>

        {hasMore && (
          <button className="btn-load-more" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? 'Loading…' : 'Load more activities'}
          </button>
        )}
      </div>

      {/* Footer */}
      <footer className="strava-footer">
        Powered by <a href="https://www.strava.com" target="_blank" rel="noopener noreferrer">Strava</a>
      </footer>
    </div>
  );
}
