/**
 * Case Log Page
 * View and manage case registry with filtering
 */

import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import Spinner from '../components/ui/Spinner';
import SeverityBadge from '../components/ui/SeverityBadge';
import AlertBanner from '../components/ui/AlertBanner';
import DrillDownDrawer from '../components/ui/DrillDownDrawer';
import { ICONS } from '../constants/icons';
import '../styles/pages.css';

const CaseLogPage = ({ onNavigate }) => {
  const [cases, setCases] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [drillDown, setDrillDown] = useState(null);
  const [filters, setFilters] = useState({
    disease: '',
    region: '',
    severity: '',
    source: '',
    patient: '',
    startDate: '',
    endDate: '',
    page: 1,
    limit: 20,
    sortBy: 'timestamp',
    sortOrder: 'desc'
  });
  const [pagination, setPagination] = useState({
    total: 0,
    pages: 0,
    currentPage: 1,
    limit: 20
  });

  useEffect(() => {
    loadCases();
  }, [filters]);

  const loadCases = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiClient.getCases(filters);

      setCases(response.data || []);
      setPagination(response.pagination || {});
    } catch (err) {
      console.error('Failed to load cases:', err);
      setError(err.message || 'Failed to load cases');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value,
      page: 1
    }));
  };

  const handleDeleteCase = async (id) => {
    if (!window.confirm('Are you sure you want to delete this case?')) {
      return;
    }

    try {
      await apiClient.deleteCase(id);
      loadCases();
    } catch (err) {
      console.error('Failed to delete case:', err);
      setError('Failed to delete case');
    }
  };

  const handleExport = async () => {
    try {
      const csv = await apiClient.exportCsv(filters);
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hurungwe-cases-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Failed to export:', err);
      setError('Failed to export cases');
    }
  };

  const formatDate = (date) => {
    const d = new Date(date);
    const formatter = new Intl.DateTimeFormat('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    return formatter.format(d);
  };

  const openCaseDrillDown = (caseItem) => {
    setDrillDown({
      kicker: 'Anonymous Case',
      title: caseItem.id?.slice(0, 8) || 'Case report',
      summary: `${caseItem.disease} was reported in ${caseItem.region} and assigned to ${caseItem.clinicName}.`,
      metrics: [
        { label: 'Disease', value: caseItem.disease },
        { label: 'Severity', value: caseItem.severity },
        { label: 'Confidence', value: caseItem.predictionConfidence ? `${Math.round(caseItem.predictionConfidence * 100)}%` : '--' },
        { label: 'Source', value: caseItem.source || '--' }
      ],
      sections: [
        {
          title: 'Symptoms',
          items: (caseItem.symptoms || []).slice(0, 8).map(symptom => ({
            label: symptom.replace(/_/g, ' '),
            value: 'reported'
          }))
        },
        {
          title: 'Location Anonymization',
          items: [
            { label: 'Region', value: caseItem.region },
            { label: 'Facility', value: caseItem.clinicName },
            { label: 'Reported', value: formatDate(caseItem.timestamp) }
          ]
        }
      ],
      actions: [
        {
          label: 'Filter Disease',
          primary: true,
          onClick: () => {
            handleFilterChange('disease', caseItem.disease);
            setDrillDown(null);
          }
        },
        {
          label: 'Filter Region',
          onClick: () => {
            handleFilterChange('region', caseItem.region);
            setDrillDown(null);
          }
        }
      ]
    });
  };

  if (isLoading && cases.length === 0) {
    return <Spinner fullPage label="Loading cases..." />;
  }

  return (
    <div className="case-registry-page">
      <div className="page-header">
        <h1>{ICONS.cases} Case Registry</h1>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={loadCases}>
            {ICONS.refresh} Refresh
          </button>
          <button className="btn btn-primary" onClick={handleExport}>
            {ICONS.export} Export CSV
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('log-case')}>
            {ICONS.add} New Case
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

      {/* Filters */}
      <div className="card">
        <div style={{ marginBottom: 'var(--spacing-lg)' }}>
          <h3 style={{ margin: '0 0 var(--spacing-md) 0' }}>{ICONS.filter} Filters</h3>
        </div>
        <div className="registry-filters">
          <div className="filter-group">
            <label>Disease</label>
            <select
              value={filters.disease}
              onChange={(e) => handleFilterChange('disease', e.target.value)}
            >
              <option value="">All Diseases</option>
              <option value="Malaria">Malaria</option>
              <option value="Typhoid">Typhoid</option>
              <option value="Pneumonia">Pneumonia</option>
              <option value="Diarrhoeal Disease">Diarrhoeal Disease</option>
              <option value="Respiratory Infection">Respiratory Infection</option>
              <option value="Cholera">Cholera</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Region</label>
            <select
              value={filters.region}
              onChange={(e) => handleFilterChange('region', e.target.value)}
            >
              <option value="">All Regions</option>
              <option value="Chitindiva">Chitindiva</option>
              <option value="Kazangarare">Kazangarare</option>
              <option value="Kebvunde">Kebvunde</option>
              <option value="Hurungwe Central">Hurungwe Central</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Severity</label>
            <select
              value={filters.severity}
              onChange={(e) => handleFilterChange('severity', e.target.value)}
            >
              <option value="">All Severities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Patient / Case</label>
            <input
              type="text"
              value={filters.patient}
              onChange={(e) => handleFilterChange('patient', e.target.value)}
              placeholder="Case ID or symptom"
            />
          </div>

          <div className="filter-group">
            <label>Source</label>
            <select
              value={filters.source}
              onChange={(e) => handleFilterChange('source', e.target.value)}
            >
              <option value="">All Sources</option>
              <option value="web-dashboard">Web Dashboard</option>
              <option value="mobile-app">Mobile App</option>
              <option value="model-prediction">Model Prediction</option>
              <option value="manual-entry">Manual Entry</option>
            </select>
          </div>

          <div className="filter-group">
            <label>From</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label>To</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Cases Table */}
      <div className="card" style={{ marginTop: 'var(--spacing-lg)', overflowX: 'auto' }}>
        {cases.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">{ICONS.empty}</div>
            <div className="empty-state-title">No Cases Found</div>
            <div className="empty-state-text">Try adjusting your filters or log a new case</div>
            <button className="btn btn-primary" onClick={() => onNavigate('log-case')}>
              {ICONS.add} Log New Case
            </button>
          </div>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Case</th>
                  <th>Disease</th>
                  <th>Symptoms</th>
                  <th>Region</th>
                  <th>Severity</th>
                  <th>Clinic</th>
                  <th>Confidence</th>
                  <th>Source</th>
                  <th>Reported</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {cases.map(caseItem => (
                  <tr key={caseItem.id} className="clickable-row" onClick={() => openCaseDrillDown(caseItem)}>
                    <td>
                      <span className="case-id">{caseItem.id?.slice(0, 8)}</span>
                    </td>
                    <td>{ICONS.diseases} {caseItem.disease}</td>
                    <td>
                      <div className="symptom-mini-list">
                        {(caseItem.symptoms || []).slice(0, 4).map(symptom => (
                          <span key={symptom}>{symptom.replace(/_/g, ' ')}</span>
                        ))}
                        {(caseItem.symptoms || []).length === 0 && <span>--</span>}
                      </div>
                    </td>
                    <td>{ICONS.regions} {caseItem.region}</td>
                    <td>
                      <SeverityBadge severity={caseItem.severity} />
                    </td>
                    <td>{caseItem.clinicName}</td>
                    <td>{caseItem.predictionConfidence ? `${Math.round(caseItem.predictionConfidence * 100)}%` : '--'}</td>
                    <td>
                      <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                        {caseItem.source === 'mobile-app' ? ICONS.sourceMobile : ICONS.sourceManual}
                        {' '}
                        {caseItem.source}
                      </span>
                    </td>
                    <td style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      {formatDate(caseItem.timestamp)}
                    </td>
                    <td>
                      <button
                        className="btn btn-small btn-danger"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDeleteCase(caseItem.id);
                        }}
                      >
                        {ICONS.close}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="registry-pagination">
                <button
                  className="pagination-item"
                  disabled={pagination.currentPage === 1}
                  onClick={() => handleFilterChange('page', pagination.currentPage - 1)}
                >
                  {ICONS.previous} Previous
                </button>
                <span style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>
                  Page {pagination.currentPage} of {pagination.pages}
                </span>
                <button
                  className="pagination-item"
                  disabled={pagination.currentPage === pagination.pages}
                  onClick={() => handleFilterChange('page', pagination.currentPage + 1)}
                >
                  Next {ICONS.next}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <div style={{ marginTop: 'var(--spacing-lg)', color: 'var(--color-text-muted)', fontSize: '12px', textAlign: 'center' }}>
        Total: {pagination.total} cases
      </div>
      <DrillDownDrawer detail={drillDown} onClose={() => setDrillDown(null)} />
    </div>
  );
};

export default CaseLogPage;
