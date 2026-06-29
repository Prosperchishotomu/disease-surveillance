/**
 * Admin Dashboard Component
 * System-wide oversight, outbreak detection, user management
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

export default function AdminDashboard() {
  const [adminStats, setAdminStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalCases: 0,
    casesLastWeek: 0,
    outbreaksDetected: 0,
    systemHealth: 'Optimal',
    topDiseases: [],
    regionalBreakdown: [],
    userActivity: [],
    alerts: [],
    dailyTimeline: [],
    summary: {
      criticalAlerts: 0,
      warningAlerts: 0,
      avgCasesPerUser: 0,
      casesPerDay: 0,
      dataCompleteness: 0
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchAdminStats = async () => {
      try {
        const data = await apiClient.get('/admin/stats');
        if (!isMounted) return;
        setAdminStats(prev => ({ ...prev, ...(data.data || {}) }));
        setError(null);
      } catch (err) {
        if (!isMounted) return;
        setError(err.message || 'Failed to fetch admin stats');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchAdminStats();
    const interval = setInterval(fetchAdminStats, 60000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const activePercent = adminStats.totalUsers > 0
    ? Math.round((adminStats.activeUsers / adminStats.totalUsers) * 100)
    : 0;

  const diseaseChart = useMemo(() => (
    adminStats.topDiseases || []
  ).map(disease => ({
    name: disease.name,
    totalCases: disease.count
  })), [adminStats.topDiseases]);

  const regionalChart = useMemo(() => (
    adminStats.regionalBreakdown || []
  ).map(region => ({
    id: region.name,
    region: region.name,
    stats: {
      totalCases: region.count,
      criticalAlerts: 0,
      warningAlerts: 0,
      topDisease: diseaseChart[0]?.name || 'No signal yet'
    }
  })), [adminStats.regionalBreakdown, diseaseChart]);

  if (loading) {
    return <Spinner fullPage label="Loading system overview..." />;
  }

  return (
    <div className="user-dashboard-page admin-command-page">
      <section className="user-command-hero">
        <div>
          <div className="stat-label">Disease Surveillance Command</div>
          <h1>{ICONS.dashboard} System Dashboard</h1>
          <p>Operational overview for Hurungwe District disease detection and outbreak response.</p>
        </div>
        <div className="hero-status-grid">
          <div>
            <span>System</span>
            <strong>{adminStats.systemHealth}</strong>
          </div>
          <div>
            <span>CHW active</span>
            <strong>{activePercent}%</strong>
          </div>
          <div>
            <span>Alerts</span>
            <strong>{adminStats.summary?.criticalAlerts || 0} HIGH</strong>
          </div>
        </div>
      </section>

      {error && (
        <div className="user-data-warning">
          <strong>{ICONS.warning} Admin sync warning</strong>
          <span>{error}. Showing the last available dashboard state.</span>
        </div>
      )}

      {adminStats.alerts.length > 0 && (
        <section className="field-panel">
          <div className="card-header">
            <h3 className="card-title">{ICONS.alert} Active Alerts</h3>
          </div>
          <div className="recent-case-list">
            {adminStats.alerts.map(alert => (
              <div className="recent-case-row" key={alert.id}>
                <div>
                  <strong>{alert.level}: {alert.disease}</strong>
                  <span>{alert.region} | {alert.count} cases in {alert.days} day{alert.days !== 1 ? 's' : ''}</span>
                </div>
                <em className={`severity-chip ${alert.level === 'CRITICAL' ? 'high' : 'medium'}`}>
                  {alert.level}
                </em>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="user-dashboard-grid">
        <div className="user-main-column">
          <div className="user-kpi-grid">
            <div className="field-kpi-card">
              <span>{ICONS.activity}</span>
              <strong>{adminStats.activeUsers}/{adminStats.totalUsers}</strong>
              <p>Active CHWs</p>
            </div>
            <div className="field-kpi-card">
              <span>{ICONS.cases}</span>
              <strong>{adminStats.totalCases}</strong>
              <p>Total cases</p>
            </div>
            <div className="field-kpi-card">
              <span>{ICONS.alert}</span>
              <strong>{adminStats.outbreaksDetected}</strong>
              <p>Outbreaks detected</p>
            </div>
            <div className="field-kpi-card">
              <span>{ICONS.metrics}</span>
              <strong>{adminStats.casesLastWeek}</strong>
              <p>Last 7 days</p>
            </div>
          </div>

          <div className="user-chart-grid">
            <DailyBarChart
              data={adminStats.dailyTimeline || []}
              label="District Daily Reporting"
              height={260}
            />
            <DiseaseDonutChart
              data={diseaseChart}
              height={260}
            />
          </div>

          {regionalChart.length > 0 && (
            <RegionRadarChart
              data={regionalChart}
              height={300}
            />
          )}
        </div>

        <aside className="user-intel-column">
          <section className="field-panel">
            <div className="card-header">
              <h3 className="card-title">{ICONS.metrics} Command Metrics</h3>
            </div>
            <div className="signal-stack">
              <div>
                <span>Critical alerts</span>
                <strong>{adminStats.summary?.criticalAlerts || 0}</strong>
              </div>
              <div>
                <span>Warning alerts</span>
                <strong>{adminStats.summary?.warningAlerts || 0}</strong>
              </div>
              <div>
                <span>Cases per day</span>
                <strong>{adminStats.summary?.casesPerDay || 0}</strong>
              </div>
              <div>
                <span>Data completeness</span>
                <strong>{adminStats.summary?.dataCompleteness || 0}%</strong>
              </div>
            </div>
          </section>

          <section className="field-panel">
            <div className="card-header">
              <h3 className="card-title">{ICONS.activity} CHW Activity</h3>
            </div>
            <div className="recent-case-list">
              {adminStats.userActivity.length > 0 ? (
                adminStats.userActivity.map(user => (
                  <div className="recent-case-row" key={user.id}>
                    <div>
                      <strong>{user.name}</strong>
                      <span>{user.facility} | {user.casesThisWeek} cases this week</span>
                    </div>
                    <em className={`severity-chip ${user.isOnline ? 'low' : 'medium'}`}>
                      {user.isOnline ? 'ONLINE' : 'OFFLINE'}
                    </em>
                  </div>
                ))
              ) : (
                <div className="empty-state">No CHW activity recorded yet</div>
              )}
            </div>
          </section>
        </aside>
      </section>

      <div className="last-activity-note">
        Last updated: {new Date().toLocaleString('en-GB')}
      </div>
    </div>
  );
}
