/**
 * User Dashboard Component
 * For CHW (Community Health Worker) - Personal statistics and case history
 */

import React, { useEffect, useMemo, useState } from 'react';
import apiClient from '../api/client';
import DailyBarChart from '../components/charts/DailyBarChart';
import DiseaseDonutChart from '../components/charts/DiseaseDonutChart';
import RegionRadarChart from '../components/charts/RegionRadarChart';
import Spinner from '../components/ui/Spinner';
import { ICONS } from '../constants/icons';
import '../styles/futuristic.css';
import '../styles/pages.css';

const emptyStats = {
  totalCasesLogged: 0,
  casesThisMonth: 0,
  accuracy: 0,
  averageSeverity: 'Low',
  highSeverity: 0,
  dailyTimeline: [],
  diseaseBreakdown: [],
  severityDistribution: {},
  regionBreakdown: [],
  clinicalSignals: {
    topDisease: 'No signal yet',
    activeFacility: 'Rural Health AI Field Unit',
    fieldCoverage: '0 catchments',
    syncHealth: 'Awaiting API sync'
  },
  recentCases: [],
  personalization: {
    name: 'CHW Agent',
    facility: 'Rural Health AI Field Unit',
    district: 'Hurungwe District',
    joinDate: new Date().toISOString()
  },
  activity: {
    lastActivity: null,
    isActive: true,
    joinedDaysAgo: 0
  }
};

export default function UserDashboard({ userId }) {
  const [stats, setStats] = useState(emptyStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchUserStats = async () => {
      try {
        const data = await apiClient.getUserStats(userId || 'chw-default');
        if (!isMounted) return;
        setStats({ ...emptyStats, ...data });
        setError(null);
      } catch (err) {
        if (!isMounted) return;
        setError(err.message || 'Failed to load user stats');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchUserStats();
    const interval = setInterval(fetchUserStats, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [userId]);

  const severityRows = useMemo(() => {
    const total = Math.max(stats.totalCasesLogged, 1);
    return ['High', 'Medium', 'Low'].map(level => ({
      level,
      count: stats.severityDistribution?.[level] || 0,
      percent: Math.round(((stats.severityDistribution?.[level] || 0) / total) * 100)
    }));
  }, [stats]);

  if (loading) {
    return <Spinner fullPage label="Loading field dashboard..." />;
  }

  return (
    <div className="user-dashboard-page">
      <section className="user-command-hero">
        <div>
          <div className="stat-label">Community Health Worker Console</div>
          <h1>{stats.personalization.name}</h1>
          <p>
            {stats.personalization.facility} | {stats.personalization.district}
          </p>
        </div>
        <div className="hero-status-grid">
          <div>
            <span>Station</span>
            <strong>{stats.activity?.isActive ? 'ACTIVE' : 'STANDBY'}</strong>
          </div>
          <div>
            <span>Joined</span>
            <strong>{stats.activity?.joinedDaysAgo || 0}d</strong>
          </div>
          <div>
            <span>Sync</span>
            <strong>PORT 3000</strong>
          </div>
        </div>
      </section>

      {error && (
        <div className="user-data-warning">
          <strong>{ICONS.warning} Stats sync warning</strong>
          <span>{error}. Showing the last available dashboard state.</span>
        </div>
      )}

      <section className="user-dashboard-grid">
        <div className="user-main-column">
          <div className="user-kpi-grid">
            <div className="field-kpi-card">
              <span>{ICONS.cases}</span>
              <strong>{stats.totalCasesLogged}</strong>
              <p>Total cases logged</p>
            </div>
            <div className="field-kpi-card">
              <span>{ICONS.activity}</span>
              <strong>{stats.casesThisMonth}</strong>
              <p>This month</p>
            </div>
            <div className="field-kpi-card">
              <span>{ICONS.model}</span>
              <strong>{stats.accuracy}%</strong>
              <p>Prediction confidence</p>
            </div>
            <div className="field-kpi-card">
              <span>{ICONS.high}</span>
              <strong>{stats.highSeverity}</strong>
              <p>High severity</p>
            </div>
          </div>

          <div className="user-chart-grid">
            <DailyBarChart
              data={stats.dailyTimeline || []}
              label="My Daily Case Reporting"
              height={260}
            />
            <DiseaseDonutChart
              data={stats.diseaseBreakdown || []}
              height={260}
            />
          </div>

          {(stats.regionBreakdown || []).length > 0 && (
            <RegionRadarChart
              data={stats.regionBreakdown}
              height={300}
            />
          )}

          <section className="field-panel">
            <div className="card-header">
              <h3 className="card-title">{ICONS.activity} Recent Case Stream</h3>
            </div>
            <div className="recent-case-list">
              {stats.recentCases.length > 0 ? (
                stats.recentCases.map((case_, idx) => (
                  <div className="recent-case-row" key={case_.id || idx}>
                    <div>
                      <strong>{case_.disease}</strong>
                      <span>
                        {new Date(case_.timestamp).toLocaleDateString('en-GB')} | {case_.region || 'Unassigned region'}
                      </span>
                    </div>
                    <em className={`severity-chip ${String(case_.severity).toLowerCase()}`}>
                      {case_.severity}
                    </em>
                  </div>
                ))
              ) : (
                <div className="empty-state">No cases logged yet</div>
              )}
            </div>
          </section>
        </div>

        <aside className="user-intel-column">
          <section className="field-panel">
            <div className="card-header">
              <h3 className="card-title">{ICONS.alert} Field Intelligence</h3>
            </div>
            <div className="signal-stack">
              <div>
                <span>Top disease signal</span>
                <strong>{stats.clinicalSignals?.topDisease}</strong>
              </div>
              <div>
                <span>Facility focus</span>
                <strong>{stats.clinicalSignals?.activeFacility}</strong>
              </div>
              <div>
                <span>Coverage</span>
                <strong>{stats.clinicalSignals?.fieldCoverage}</strong>
              </div>
              <div>
                <span>System state</span>
                <strong>{stats.clinicalSignals?.syncHealth}</strong>
              </div>
            </div>
          </section>

          <section className="field-panel">
            <div className="card-header">
              <h3 className="card-title">{ICONS.metrics} Severity Mix</h3>
            </div>
            <div className="severity-bars">
              {severityRows.map(row => (
                <div className="severity-bar-row" key={row.level}>
                  <div>
                    <span>{row.level}</span>
                    <strong>{row.count}</strong>
                  </div>
                  <div className="severity-track">
                    <span
                      className={`severity-fill ${row.level.toLowerCase()}`}
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="field-panel system-briefing">
            <div className="card-header">
              <h3 className="card-title">{ICONS.info} System Briefing</h3>
            </div>
            <p>
              The CHW console tracks submitted disease reports, prediction confidence,
              severity distribution, catchment coverage, and recent reporting activity.
              Data is refreshed every 30 seconds from the local API on port 3000.
            </p>
            <p>
              The dashboard keeps the futuristic surveillance style while making the right
              side useful for field intelligence, sync state, and rapid clinical review.
            </p>
          </section>
        </aside>
      </section>

      {stats.activity?.lastActivity && (
        <div className="last-activity-note">
          Last activity: {new Date(stats.activity.lastActivity).toLocaleString('en-GB')}
        </div>
      )}
    </div>
  );
}
