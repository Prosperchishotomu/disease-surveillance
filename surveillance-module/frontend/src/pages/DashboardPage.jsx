/**
 * Dashboard Page
 * Main surveillance hub with alerts, metrics, charts
 */

import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import AlertBanner from '../components/ui/AlertBanner';
import MetricCard from '../components/ui/MetricCard';
import Spinner from '../components/ui/Spinner';
import DailyBarChart from '../components/charts/DailyBarChart';
import DiseaseDonutChart from '../components/charts/DiseaseDonutChart';
import RegionRadarChart from '../components/charts/RegionRadarChart';
import DrillDownDrawer from '../components/ui/DrillDownDrawer';
import { ICONS } from '../constants/icons';
import '../styles/pages.css';

const DashboardPage = ({ onNavigate }) => {
  const [alerts, setAlerts] = useState([]);
  const [metrics, setMetrics] = useState({
    totalCases: 0,
    highSeverity: 0,
    criticalAlerts: 0,
    warningAlerts: 0,
    last7Days: 0
  });
  const [regions, setRegions] = useState([]);
  const [diseases, setDiseases] = useState([]);
  const [dailyTimeline, setDailyTimeline] = useState([]);
  const [selectedChartInsight, setSelectedChartInsight] = useState(null);
  const [drillDown, setDrillDown] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    if (alerts.length === 0) return;

    const critical = alerts.find(alert => alert.level === 'CRITICAL');
    const topAlert = critical || alerts[0];
    if (!topAlert || !('Notification' in window)) return;

    if (Notification.permission === 'granted') {
      new Notification(`${topAlert.level}: ${topAlert.disease}`, {
        body: `${topAlert.count} high-severity cases in ${topAlert.region}. ${topAlert.action}`,
        tag: topAlert.id
      });
    } else if (Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(`${topAlert.level}: ${topAlert.disease}`, {
            body: `${topAlert.count} high-severity cases in ${topAlert.region}.`,
            tag: topAlert.id
          });
        }
      });
    }
  }, [alerts]);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [alertsRes, regionsRes, diseasesRes, trendsRes] = await Promise.all([
        apiClient.getAlerts(),
        apiClient.getRegions(),
        apiClient.getDiseases(),
        apiClient.getTrends()
      ]);

      setAlerts(alertsRes.data || []);
      setRegions(Array.isArray(regionsRes) ? regionsRes : []);
      setDiseases(Array.isArray(diseasesRes) ? diseasesRes : []);
      setDailyTimeline(Array.isArray(trendsRes.dailyTimeline) ? trendsRes.dailyTimeline : []);

      // Calculate metrics
      const criticalCount = (alertsRes.data || []).filter(a => a.level === 'CRITICAL').length;
      const warningCount = (alertsRes.data || []).filter(a => a.level === 'WARNING').length;

      const diseaseList = Array.isArray(diseasesRes) ? diseasesRes : [];
      const totalCases = diseaseList.reduce((sum, d) => sum + d.totalCases, 0);
      const highSeverity = diseaseList.reduce((sum, d) => sum + d.highSeverity, 0);
      const last7Days = diseaseList.reduce((sum, d) => sum + d.last7Days, 0);

      setMetrics({
        totalCases,
        highSeverity,
        criticalAlerts: criticalCount,
        warningAlerts: warningCount,
        last7Days
      });
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <Spinner fullPage label="Loading dashboard..." />;
  }

  const chartDataDaily = dailyTimeline.map(day => ({
    date: day.date,
    count: day.count
  }));

  const handleDailyClick = (day) => {
    setSelectedChartInsight({
      title: 'Daily case signal',
      body: `${day.count} cases were reported on ${new Date(day.date).toLocaleDateString('en-GB')}.`,
      actionLabel: 'Open registry',
      action: () => onNavigate('cases')
    });
  };

  const handleDiseaseClick = (disease) => {
    setSelectedChartInsight({
      title: `${disease.name} disease profile`,
      body: `${disease.totalCases} total cases, ${disease.highSeverity} high-severity cases, ${disease.last7Days} in the last 7 days.`,
      actionLabel: 'Open diseases',
      action: () => onNavigate('diseases')
    });
  };

  const handleRegionClick = (region) => {
    setSelectedChartInsight({
      title: `${region.region} regional signal`,
      body: `${region.stats.totalCases} total cases, ${region.stats.criticalAlerts} critical alerts, top disease: ${region.stats.topDisease}.`,
      actionLabel: 'Open regions',
      action: () => onNavigate('regions')
    });
  };

  const openMetricDrillDown = (metric) => {
    const details = {
      totalCases: {
        title: 'Total Case Load',
        summary: `${metrics.totalCases} reports are currently recorded across all disease and regional surveillance logs.`,
        metrics: [
          { label: 'Total cases', value: metrics.totalCases },
          { label: 'Diseases tracked', value: diseases.length },
          { label: 'Regions tracked', value: regions.length },
          { label: 'Last 7 days', value: metrics.last7Days }
        ],
        actions: [{ label: 'Open Case Registry', primary: true, onClick: () => onNavigate('cases') }]
      },
      highSeverity: {
        title: 'High Severity Reports',
        summary: `${metrics.highSeverity} reports are marked high severity and should be reviewed against active outbreak rules.`,
        metrics: [
          { label: 'High severity', value: metrics.highSeverity },
          { label: 'Critical alerts', value: metrics.criticalAlerts }
        ],
        actions: [{ label: 'Open Diseases', primary: true, onClick: () => onNavigate('diseases') }]
      },
      criticalAlerts: {
        title: 'Critical Alerts',
        summary: `${metrics.criticalAlerts} critical alerts are active. Critical alerts indicate at least 5 high-severity reports in 7 days.`,
        metrics: [
          { label: 'Critical', value: metrics.criticalAlerts },
          { label: 'Warning', value: metrics.warningAlerts }
        ],
        actions: [{ label: 'Open Regions', primary: true, onClick: () => onNavigate('regions') }]
      },
      last7Days: {
        title: 'Last 7 Days',
        summary: `${metrics.last7Days} reports were logged in the last 7 days.`,
        metrics: dailyTimeline.map(day => ({
          label: new Date(day.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
          value: day.count
        })),
        actions: [{ label: 'Open Registry', primary: true, onClick: () => onNavigate('cases') }]
      }
    };

    setDrillDown(details[metric]);
  };

  const generateClinicalReport = () => {
    const generatedAt = new Date().toLocaleString('en-GB');
    const rows = alerts.map(alert => `
      <tr>
        <td>${alert.level}</td>
        <td>${alert.disease}</td>
        <td>${alert.region}</td>
        <td>${alert.count}</td>
        <td>${alert.action}</td>
      </tr>
    `).join('');
    const diseaseRows = diseases.map(disease => `
      <tr>
        <td>${disease.name}</td>
        <td>${disease.totalCases}</td>
        <td>${disease.highSeverity}</td>
        <td>${disease.last7Days}</td>
        <td>${disease.mostAffected}</td>
      </tr>
    `).join('');
    const report = window.open('', '_blank');
    report.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Clinical Surveillance Report</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 32px; color: #111827; }
            h1, h2 { margin-bottom: 6px; }
            .meta { color: #4b5563; margin-bottom: 24px; }
            table { border-collapse: collapse; width: 100%; margin: 16px 0 28px; }
            th, td { border: 1px solid #d1d5db; padding: 8px; vertical-align: top; font-size: 12px; }
            th { background: #f3f4f6; text-align: left; }
            .standard { border-left: 4px solid #059669; padding-left: 12px; color: #374151; }
            @media print { button { display: none; } }
          </style>
        </head>
        <body>
          <button onclick="window.print()">Save as PDF</button>
          <h1>Clinical Disease Surveillance Report</h1>
          <div class="meta">Generated: ${generatedAt} | Module: Rural Health AI Surveillance | Location scope: Hurungwe District</div>
          <div class="standard">
            Alert standard: WARNING at 3 or more high-severity reports for the same disease and region in 7 days; CRITICAL at 5 or more.
            Reports remain anonymized and are grouped by facility catchment region.
          </div>
          <h2>Active Outbreak Alerts</h2>
          <table>
            <thead><tr><th>Level</th><th>Disease</th><th>Region</th><th>Cases</th><th>Required clinical action</th></tr></thead>
            <tbody>${rows || '<tr><td colspan="5">No active outbreak alerts.</td></tr>'}</tbody>
          </table>
          <h2>Disease Situation</h2>
          <table>
            <thead><tr><th>Disease</th><th>Total</th><th>High severity</th><th>Last 7 days</th><th>Most affected region</th></tr></thead>
            <tbody>${diseaseRows}</tbody>
          </table>
        </body>
      </html>
    `);
    report.document.close();
    report.focus();
  };

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>{ICONS.dashboard} Surveillance Dashboard</h1>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={generateClinicalReport}>
            {ICONS.export} PDF Report
          </button>
          <button className="btn btn-secondary" onClick={loadDashboardData}>
            {ICONS.refresh} Refresh
          </button>
        </div>
      </div>

      {error && (
        <AlertBanner
          level="warning"
          title="Data Loading Warning"
          message={error}
          action={<button className="btn btn-small btn-primary" onClick={loadDashboardData}>Retry</button>}
        />
      )}

      {/* Alerts Section */}
      {alerts.length > 0 && (
        <div className="alerts-section">
          <h2 style={{ margin: 0 }}>{ICONS.alert} Active Alerts</h2>
          <div className="clinical-alert-console">
            <div>
              <div className="stat-label">Outbreak Notification Logic</div>
              <strong>3 high-severity reports in 7 days triggers WARNING. 5 triggers CRITICAL.</strong>
            </div>
            <button className="btn btn-small btn-primary" onClick={() => openMetricDrillDown('criticalAlerts')}>
              Review Alerts
            </button>
          </div>
          <div className="alerts-grid">
            {alerts.slice(0, 3).map(alert => (
              <AlertBanner
                key={alert.id}
                level={alert.level === 'CRITICAL' ? 'critical' : 'warning'}
                title={`${alert.level === 'CRITICAL' ? ICONS.critical : ICONS.warning} ${alert.level}`}
                message={`${alert.disease} in ${alert.region}: ${alert.count} High-severity cases (threshold: ${alert.threshold})`}
                isDismissible={false}
              />
            ))}
          </div>
        </div>
      )}

      {/* Metrics Section */}
      <div className="metrics-section">
        <h2 style={{ margin: 0 }}>{ICONS.metrics} Key Metrics</h2>
        <div className="metrics-grid">
          <MetricCard
            label="Total Cases"
            value={metrics.totalCases}
            icon={ICONS.cases}
            color="accent"
            onClick={() => openMetricDrillDown('totalCases')}
          />
          <MetricCard
            label="High Severity"
            value={metrics.highSeverity}
            icon={ICONS.critical}
            color="critical"
            onClick={() => openMetricDrillDown('highSeverity')}
          />
          <MetricCard
            label="Critical Alerts"
            value={metrics.criticalAlerts}
            icon={ICONS.high}
            color="critical"
            onClick={() => openMetricDrillDown('criticalAlerts')}
          />
          <MetricCard
            label="Last 7 Days"
            value={metrics.last7Days}
            icon={ICONS.activity}
            color="warning"
            onClick={() => openMetricDrillDown('last7Days')}
          />
        </div>
      </div>

      {/* Charts Section */}
      <div className="charts-section">
        <div className="chart-panel">
          <DailyBarChart
            data={chartDataDaily}
            label="Daily Case Reporting"
            height={280}
            onBarClick={handleDailyClick}
          />
        </div>
        {diseases.length > 0 && (
          <div className="chart-panel">
            <DiseaseDonutChart
              data={diseases}
              height={280}
              onSliceClick={handleDiseaseClick}
            />
          </div>
        )}
      </div>

      {selectedChartInsight && (
        <AlertBanner
          level="info"
          title={selectedChartInsight.title}
          message={selectedChartInsight.body}
          onClose={() => setSelectedChartInsight(null)}
          action={(
            <button className="btn btn-small btn-primary" onClick={selectedChartInsight.action}>
              {selectedChartInsight.actionLabel}
            </button>
          )}
        />
      )}

      {regions.length > 0 && (
        <div className="outbreak-3d-panel">
          <div className="outbreak-3d-header">
            <div>
              <div className="stat-label">3D Regional Situation</div>
              <h3>Outbreak terrain by catchment load</h3>
            </div>
          </div>
          <div className="outbreak-3d-stage">
            {regions.map(region => {
              const height = Math.max(18, Math.min(150, region.stats.totalCases * 12));
              const alertClass = region.stats.criticalAlerts > 0 ? 'critical' : region.stats.warningAlerts > 0 ? 'warning' : 'normal';
              return (
                <button
                  key={region.id}
                  type="button"
                  className={`outbreak-tower ${alertClass}`}
                  style={{ '--tower-height': `${height}px` }}
                  onClick={() => handleRegionClick(region)}
                  title={`${region.region}: ${region.stats.totalCases} reports`}
                >
                  <span>{region.stats.totalCases}</span>
                  <small>{region.region.replace(' Region', '')}</small>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {regions.length > 0 && (
        <div className="chart-full">
          <RegionRadarChart
            data={regions}
            height={300}
            onPointClick={handleRegionClick}
          />
        </div>
      )}

      {/* Recent Cases Timeline */}
      <div className="timeline-section">
        <h2>{ICONS.activity} Recent Activity</h2>
        <div className="timeline">
          <div className="timeline-item">
            <div className="timeline-marker">{ICONS.cases}</div>
            <div className="timeline-content">
              <div className="timeline-title">Dashboard Loaded</div>
              <div className="timeline-time">{new Date().toLocaleTimeString('en-GB')}</div>
              <div className="timeline-description">Real-time surveillance data updated</div>
            </div>
          </div>
          {alerts.length > 0 && (
            <div className="timeline-item" style={{ borderLeftColor: 'var(--color-critical)' }}>
              <div className="timeline-marker">{ICONS.critical}</div>
              <div className="timeline-content">
                <div className="timeline-title">{alerts.length} Active Alert{alerts.length !== 1 ? 's' : ''}</div>
                <div className="timeline-time">Updated just now</div>
                <div className="timeline-description">Monitor for outbreak patterns</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div style={{ marginTop: 'var(--spacing-xl)' }}>
        <h2>{ICONS.info} Quick Actions</h2>
        <div className="quick-actions">
          <button
            className="action-button"
            onClick={() => onNavigate('log-case')}
          >
            <div className="action-icon">{ICONS.add}</div>
            <div className="action-label">Log New Case</div>
          </button>
          <button
            className="action-button"
            onClick={() => onNavigate('cases')}
          >
            <div className="action-icon">{ICONS.cases}</div>
            <div className="action-label">View Registry</div>
          </button>
          <button
            className="action-button"
            onClick={() => onNavigate('regions')}
          >
            <div className="action-icon">{ICONS.regions}</div>
            <div className="action-label">Regions</div>
          </button>
          <button
            className="action-button"
            onClick={() => onNavigate('diseases')}
          >
            <div className="action-icon">{ICONS.diseases}</div>
            <div className="action-label">Diseases</div>
          </button>
        </div>
      </div>

      <DrillDownDrawer detail={drillDown} onClose={() => setDrillDown(null)} />
    </div>
  );
};

export default DashboardPage;
