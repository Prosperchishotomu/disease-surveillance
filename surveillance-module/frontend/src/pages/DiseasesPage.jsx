/**
 * Diseases Page
 * Display disease-specific statistics and trends
 */

import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import Spinner from '../components/ui/Spinner';
import AlertBanner from '../components/ui/AlertBanner';
import SeverityBadge from '../components/ui/SeverityBadge';
import ProgressBar from '../components/ui/ProgressBar';
import DrillDownDrawer from '../components/ui/DrillDownDrawer';
import { ICONS } from '../constants/icons';
import '../styles/pages.css';

const DiseasesPage = () => {
  const [diseases, setDiseases] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [drillDown, setDrillDown] = useState(null);
  const [filters, setFilters] = useState({
    disease: '',
    region: '',
    patient: '',
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    loadDiseases();
  }, [filters]);

  const loadDiseases = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const data = await apiClient.getDiseases(filters);
      setDiseases(data || []);
    } catch (err) {
      console.error('Failed to load diseases:', err);
      setError(err.message || 'Failed to load diseases');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return '--';
    const d = new Date(date);
    const formatter = new Intl.DateTimeFormat('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
    return formatter.format(d);
  };

  const openDiseaseDrillDown = (disease, focus = 'Overview') => {
    setDrillDown({
      kicker: focus,
      title: disease.name,
      summary: `${disease.totalCases} total reports. ${disease.last7Days} were reported in the last 7 days and ${disease.highSeverity} are high severity.`,
      metrics: [
        { label: 'Total Cases', value: disease.totalCases },
        { label: 'Last 7 Days', value: disease.last7Days },
        { label: 'Last 30 Days', value: disease.last30Days },
        { label: 'High Severity', value: disease.highSeverity }
      ],
      sections: [
        {
          title: 'Severity Breakdown',
          items: [
            { label: 'Low', value: disease.lowSeverity },
            { label: 'Medium', value: disease.mediumSeverity },
            { label: 'High', value: disease.highSeverity }
          ]
        },
        {
          title: 'Regional Signal',
          items: [
            { label: 'Most affected region', value: disease.mostAffected || 'None' },
            { label: 'Last reported', value: formatDate(disease.lastReportedAt) },
            { label: 'Trend', value: disease.trend }
          ]
        }
      ],
      actions: [
        {
          label: 'Filter This Disease',
          primary: true,
          onClick: () => {
            setFilters(prev => ({ ...prev, disease: disease.name }));
            setDrillDown(null);
          }
        },
        {
          label: 'Open Affected Region',
          onClick: () => {
            setFilters(prev => ({ ...prev, region: disease.mostAffected || '' }));
            setDrillDown(null);
          }
        }
      ]
    });
  };

  if (isLoading) {
    return <Spinner fullPage label="Loading diseases..." />;
  }

  const maxCases = Math.max(...diseases.map(d => d.totalCases), 1);

  return (
    <div className="diseases-page">
      <div className="page-header">
        <h1>{ICONS.diseases} Disease Analytics</h1>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={loadDiseases}>
            {ICONS.refresh} Refresh
          </button>
        </div>
      </div>

      {error && (
        <AlertBanner
          level="warning"
          title="Error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      <div className="card compact-card">
        <div className="registry-filters">
          <div className="filter-group">
            <label>Disease</label>
            <input
              type="text"
              value={filters.disease}
              onChange={(e) => setFilters(prev => ({ ...prev, disease: e.target.value }))}
              placeholder="Malaria"
            />
          </div>
          <div className="filter-group">
            <label>Region</label>
            <input
              type="text"
              value={filters.region}
              onChange={(e) => setFilters(prev => ({ ...prev, region: e.target.value }))}
              placeholder="Chitindiva"
            />
          </div>
          <div className="filter-group">
            <label>Patient / Case</label>
            <input
              type="text"
              value={filters.patient}
              onChange={(e) => setFilters(prev => ({ ...prev, patient: e.target.value }))}
              placeholder="Case ID or symptom"
            />
          </div>
          <div className="filter-group">
            <label>From</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
            />
          </div>
          <div className="filter-group">
            <label>To</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
            />
          </div>
        </div>
      </div>

      {diseases.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">{ICONS.diseases}</div>
            <div className="empty-state-title">No Diseases Found</div>
            <div className="empty-state-text">No disease data available yet</div>
          </div>
        </div>
      ) : (
        <div className="diseases-grid">
          {diseases.map((disease, idx) => (
            <div
              key={idx}
              className="disease-card interactive-card"
              role="button"
              tabIndex={0}
              onClick={() => openDiseaseDrillDown(disease)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  openDiseaseDrillDown(disease);
                }
              }}
            >
              <div className="disease-header">
                <div className="disease-name">{disease.name}</div>
                <div style={{
                  fontSize: '24px'
                }}>
                  {disease.trend === 'up' ? ICONS.up : disease.trend === 'down' ? ICONS.down : ICONS.stable}
                </div>
              </div>

              <div className="disease-stats">
                <button type="button" className="stat-click-tile" onClick={(event) => { event.stopPropagation(); openDiseaseDrillDown(disease, 'Total Cases'); }}>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                    Total Cases
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: '700', fontFamily: 'var(--font-mono)' }}>
                    {disease.totalCases}
                  </div>
                </button>

                <button type="button" className="stat-click-tile" onClick={(event) => { event.stopPropagation(); openDiseaseDrillDown(disease, 'Last 7 Days'); }}>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                    Last 7 Days
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: '700', fontFamily: 'var(--font-mono)', color: 'var(--color-warning)' }}>
                    {disease.last7Days}
                  </div>
                </button>

                <button type="button" className="stat-click-tile" onClick={(event) => { event.stopPropagation(); openDiseaseDrillDown(disease, 'Last 30 Days'); }}>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                    Last 30 Days
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: '700', fontFamily: 'var(--font-mono)' }}>
                    {disease.last30Days}
                  </div>
                </button>
              </div>

              <button type="button" className="section-click-block" onClick={(event) => { event.stopPropagation(); openDiseaseDrillDown(disease, 'Severity Breakdown'); }}>
                <div style={{ fontSize: '13px', fontWeight: '600', marginBottom: 'var(--spacing-md)' }}>
                  {ICONS.metrics} Severity Breakdown
                </div>

                <div style={{ display: 'flex', gap: 'var(--spacing-sm)', marginBottom: 'var(--spacing-md)' }}>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                      {ICONS.low} Low
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: '700' }}>
                      {disease.lowSeverity}
                    </div>
                  </div>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                      {ICONS.medium} Medium
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: '700' }}>
                      {disease.mediumSeverity}
                    </div>
                  </div>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                      {ICONS.high} High
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--color-critical)' }}>
                      {disease.highSeverity}
                    </div>
                  </div>
                </div>

                <ProgressBar
                  value={disease.highSeverity}
                  max={disease.totalCases || 1}
                  label="High Severity Cases"
                  variant="critical"
                />
              </button>

              {disease.mostAffected && (
                <button type="button" className="section-click-block" onClick={(event) => { event.stopPropagation(); openDiseaseDrillDown(disease, 'Most Affected Region'); }}>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                    {ICONS.regions} Most Affected Region
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--color-accent)' }}>
                    {disease.mostAffected}
                  </div>
                </button>
              )}

              <div style={{
                fontSize: '12px',
                color: 'var(--color-text-muted)',
                borderTop: '1px solid var(--color-border)',
                paddingTop: 'var(--spacing-md)'
              }}>
                {disease.lastReportedAt && (
                  <div>
                    <div>{ICONS.activity} Last Reported</div>
                    <div style={{ marginTop: '4px' }}>{formatDate(disease.lastReportedAt)}</div>
                  </div>
                )}
              </div>

              <div style={{
                display: 'flex',
                gap: 'var(--spacing-sm)',
                marginTop: 'var(--spacing-md)'
              }}>
                <SeverityBadge severity="Low" showIcon={true} />
                <SeverityBadge severity="Medium" showIcon={true} />
                <SeverityBadge severity="High" showIcon={true} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary Stats */}
      {diseases.length > 0 && (
        <div className="card" style={{ marginTop: 'var(--spacing-lg)' }}>
          <div style={{ marginBottom: 'var(--spacing-lg)' }}>
            <h3 style={{ margin: 0 }}>{ICONS.metrics} Epidemiological Summary</h3>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 'var(--spacing-md)'
          }}>
            <button type="button" className="stat-click-tile" onClick={() => setDrillDown({
              title: 'Disease Coverage',
              summary: `${diseases.length} diseases currently appear in the filtered surveillance records.`,
              metrics: [{ label: 'Diseases', value: diseases.length }],
              actions: [{ label: 'Clear Disease Filter', primary: true, onClick: () => setFilters(prev => ({ ...prev, disease: '' })) }]
            })}>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                Total Diseases
              </div>
              <div style={{ fontSize: '24px', fontWeight: '700', fontFamily: 'var(--font-mono)' }}>
                {diseases.length}
              </div>
            </button>

            <button type="button" className="stat-click-tile" onClick={() => setDrillDown({
              title: 'Total Case Load',
              summary: 'Total case count across the current disease filters.',
              metrics: [{ label: 'Cases', value: diseases.reduce((sum, d) => sum + d.totalCases, 0) }]
            })}>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                Total Cases
              </div>
              <div style={{ fontSize: '24px', fontWeight: '700', fontFamily: 'var(--font-mono)' }}>
                {diseases.reduce((sum, d) => sum + d.totalCases, 0)}
              </div>
            </button>

            <button type="button" className="stat-click-tile" onClick={() => setDrillDown({
              title: 'High Severity Load',
              summary: 'High severity reports across the current disease filters.',
              metrics: [{ label: 'High Severity', value: diseases.reduce((sum, d) => sum + d.highSeverity, 0) }]
            })}>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                High Severity
              </div>
              <div style={{ fontSize: '24px', fontWeight: '700', fontFamily: 'var(--font-mono)', color: 'var(--color-critical)' }}>
                {diseases.reduce((sum, d) => sum + d.highSeverity, 0)}
              </div>
            </button>

            <button type="button" className="stat-click-tile" onClick={() => setDrillDown({
              title: 'Recent Case Load',
              summary: 'Reports logged during the last 7 days across the current filters.',
              metrics: [{ label: 'Last 7 Days', value: diseases.reduce((sum, d) => sum + d.last7Days, 0) }]
            })}>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                Last 7 Days Total
              </div>
              <div style={{ fontSize: '24px', fontWeight: '700', fontFamily: 'var(--font-mono)', color: 'var(--color-warning)' }}>
                {diseases.reduce((sum, d) => sum + d.last7Days, 0)}
              </div>
            </button>
          </div>
        </div>
      )}

      <DrillDownDrawer detail={drillDown} onClose={() => setDrillDown(null)} />
    </div>
  );
};

export default DiseasesPage;
