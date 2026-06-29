import React, { useEffect, useMemo, useState } from 'react';
import apiClient from '../api/client';
import Spinner from '../components/ui/Spinner';
import AlertBanner from '../components/ui/AlertBanner';
import ProgressBar from '../components/ui/ProgressBar';
import { ICONS } from '../constants/icons';
import '../styles/pages.css';

const ModelPage = () => {
  const [model, setModel] = useState(null);
  const [symptomQuery, setSymptomQuery] = useState('');
  const [matches, setMatches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadModel();
  }, []);

  useEffect(() => {
    let isMounted = true;
    const query = symptomQuery.trim();

    if (!query) {
      setMatches([]);
      return undefined;
    }

    const timer = setTimeout(() => {
      apiClient.getSymptoms(query)
        .then(data => {
          if (isMounted) {
            setMatches(data.slice(0, 5));
          }
        })
        .catch(err => {
          console.error('Failed to match symptom:', err);
        });
    }, 180);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [symptomQuery]);

  const loadModel = async () => {
    try {
      setIsLoading(true);
      setError(null);
      setModel(await apiClient.getModel());
    } catch (err) {
      console.error('Failed to load model:', err);
      setError(err.message || 'Failed to load model metadata');
    } finally {
      setIsLoading(false);
    }
  };

  const topDiseases = useMemo(() => (model?.diseases || []).slice(0, 16), [model]);

  if (isLoading) {
    return <Spinner fullPage label="Loading model..." />;
  }

  return (
    <div className="model-page">
      <div className="page-header">
        <h1>{ICONS.model} Model</h1>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={loadModel}>
            {ICONS.refresh} Refresh
          </button>
        </div>
      </div>

      {error && (
        <AlertBanner
          level="warning"
          title="Model Error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {model && (
        <>
          <div className="model-grid">
            <div className="model-panel">
              <div className="stat-label">Model Type</div>
              <h3>{model.modelType}</h3>
              <div className="model-meta">
                <span>{model.rowCount} dataset rows</span>
                <span>{model.symptomCount} symptoms</span>
                <span>{model.diseaseCount} diseases</span>
              </div>
            </div>

            <div className="model-panel">
              <div className="stat-label">Validation Accuracy</div>
              <div className="model-score">{Math.round((model.validation?.accuracy || 0) * 100)}%</div>
              <ProgressBar value={Math.round((model.validation?.accuracy || 0) * 100)} max={100} variant="primary" />
            </div>

            <div className="model-panel">
              <div className="stat-label">Validation Split</div>
              <h3>{model.validation?.strategy}</h3>
              <div className="model-meta">
                <span>{model.validation?.trainRows} train</span>
                <span>{model.validation?.validationRows} validation</span>
              </div>
            </div>
          </div>

          <div className="model-grid two">
            <div className="model-panel">
              <div className="form-section-title">{ICONS.filter} Spelling-Tolerant Symptom Lookup</div>
              <input
                type="text"
                value={symptomQuery}
                onChange={(e) => setSymptomQuery(e.target.value)}
                placeholder="Try feever, headach, stomack pain"
              />
              {matches.length > 0 && (
                <div className="model-match-list">
                  {matches.map(match => (
                    <div key={match.key} className="model-match-row">
                      <span>{match.label}</span>
                      <span>{Math.round((match.score || 1) * 100)}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="model-panel">
              <div className="form-section-title">{ICONS.ok} Overfitting Controls</div>
              <div className="model-chip-list">
                {(model.overfittingControls || []).map(control => (
                  <span key={control} className="model-chip">{control}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="model-panel">
            <div className="form-section-title">{ICONS.diseases} Disease Labels</div>
            <div className="model-chip-list">
              {topDiseases.map(disease => (
                <span key={disease} className="model-chip">{disease}</span>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ModelPage;
