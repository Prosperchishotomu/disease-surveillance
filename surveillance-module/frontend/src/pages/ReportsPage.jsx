import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { ICONS } from '../constants/icons';

const ReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      try {
        const response = await apiClient.getCases();
        if (response.success) {
          setReports(response.data);
        }
      } catch (err) {
        console.error('Failed to load cases', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const handleExport = async (type) => {
    if (type === 'CSV') {
      try {
        const csvData = await apiClient.exportCsv({
          severity: filter === 'ALL' ? undefined : filter === 'CRITICAL' ? 'High' : 'Medium'
        });
        const blob = new Blob([csvData], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Disease_Surveillance_Report_${new Date().toISOString().slice(0,10)}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      } catch (e) {
        alert('Failed to export CSV: ' + e.message);
      }
    } else {
      alert(`Generating ${type} Report. Please wait... \n\n(This is a simulated export for the dashboard presentation)`);
    }
  };

  const filteredReports = reports.filter(r => {
    if (filter === 'ALL') return true;
    if (filter === 'CRITICAL' && r.severity === 'High') return true;
    if (filter === 'WARNING' && r.severity === 'Medium') return true;
    return false;
  });

  return (
    <div className="reports-page" style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '24px', color: 'var(--color-text)', marginBottom: '8px' }}>Reporting Engine</h1>
          <p style={{ color: 'var(--color-text-muted)' }}>Generate and export epidemiological data for ministry submission.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            onClick={() => handleExport('CSV')}
            style={{ 
              background: 'white', border: '1px solid var(--color-border)', color: 'var(--color-text)', 
              padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: '600',
              display: 'flex', alignItems: 'center', gap: '8px'
            }}>
            {ICONS.export} Export CSV
          </button>
          <button 
            onClick={() => handleExport('PDF')}
            style={{ 
              background: '#c0392b', border: 'none', color: 'white', 
              padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: '600',
              display: 'flex', alignItems: 'center', gap: '8px'
            }}>
            {ICONS.export} Generate PDF
          </button>
        </div>
      </div>

      <div style={{ 
        background: 'var(--color-surface)', borderRadius: '12px', padding: '24px',
        boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
      }}>
        
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          {['ALL', 'CRITICAL', 'WARNING'].map(f => (
            <button 
              key={f}
              onClick={() => setFilter(f)}
              style={{
                background: filter === f ? 'var(--color-primary)' : 'var(--color-bg)',
                color: filter === f ? 'white' : 'var(--color-text-muted)',
                border: filter === f ? 'none' : '1px solid var(--color-border)',
                padding: '8px 16px', borderRadius: '20px', cursor: 'pointer', fontWeight: '600', fontSize: '13px'
              }}>
              {f} Cases
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
            <div style={{ fontSize: '32px', animation: 'spin 1s linear infinite', marginBottom: '16px' }}>{ICONS.spin}</div>
            <p>Aggregating report data...</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '12px 16px', fontWeight: '600' }}>Date</th>
                  <th style={{ padding: '12px 16px', fontWeight: '600' }}>Disease</th>
                  <th style={{ padding: '12px 16px', fontWeight: '600' }}>Severity</th>
                  <th style={{ padding: '12px 16px', fontWeight: '600' }}>Region</th>
                  <th style={{ padding: '12px 16px', fontWeight: '600' }}>Source</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map(report => (
                  <tr key={report.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '16px', color: 'var(--color-text)' }}>
                      {new Date(report.timestamp).toLocaleString()}
                    </td>
                    <td style={{ padding: '16px', fontWeight: '600', color: 'var(--color-text)' }}>
                      {report.disease}
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span style={{ 
                        background: report.severity === 'High' ? 'rgba(231, 76, 60, 0.1)' : 
                                    report.severity === 'Medium' ? 'rgba(230, 126, 34, 0.1)' : 
                                    'rgba(46, 204, 113, 0.1)',
                        color: report.severity === 'High' ? '#c0392b' : 
                               report.severity === 'Medium' ? '#d35400' : 
                               '#27ae60',
                        padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: '700', textTransform: 'uppercase'
                      }}>
                        {report.severity}
                      </span>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--color-text-muted)' }}>{report.region}</td>
                    <td style={{ padding: '16px', color: 'var(--color-text-muted)', fontSize: '14px' }}>
                      {report.source === 'mobile-app' ? ICONS.sourceMobile : 'Web'} {report.source}
                    </td>
                  </tr>
                ))}
                {filteredReports.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>
                      No reports match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
