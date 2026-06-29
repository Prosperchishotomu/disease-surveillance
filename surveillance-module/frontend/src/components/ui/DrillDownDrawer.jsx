import React from 'react';
import { ICONS } from '../../constants/icons';

const DrillDownDrawer = ({ detail, onClose }) => {
  if (!detail) {
    return null;
  }

  return (
    <div className="drill-overlay" role="dialog" aria-modal="true" aria-label={detail.title}>
      <aside className="drill-drawer">
        <div className="drill-header">
          <div>
            <div className="stat-label">{detail.kicker || 'Details'}</div>
            <h3>{detail.title}</h3>
          </div>
          <button type="button" className="btn btn-small btn-secondary" onClick={onClose}>
            {ICONS.close}
          </button>
        </div>

        {detail.summary && (
          <p className="drill-summary">{detail.summary}</p>
        )}

        {detail.metrics?.length > 0 && (
          <div className="drill-metrics">
            {detail.metrics.map(metric => (
              <button
                key={metric.label}
                type="button"
                className="drill-metric"
                onClick={metric.onClick}
              >
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
              </button>
            ))}
          </div>
        )}

        {detail.sections?.length > 0 && (
          <div className="drill-sections">
            {detail.sections.map(section => (
              <section key={section.title} className="drill-section">
                <h4>{section.title}</h4>
                {section.items?.map(item => (
                  <button
                    key={`${section.title}-${item.label}`}
                    type="button"
                    className="drill-row"
                    onClick={item.onClick}
                  >
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </button>
                ))}
              </section>
            ))}
          </div>
        )}

        {detail.actions?.length > 0 && (
          <div className="drill-actions">
            {detail.actions.map(action => (
              <button
                key={action.label}
                type="button"
                className={`btn ${action.primary ? 'btn-primary' : 'btn-secondary'}`}
                onClick={action.onClick}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
};

export default DrillDownDrawer;
