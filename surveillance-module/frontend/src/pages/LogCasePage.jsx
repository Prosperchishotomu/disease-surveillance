/**
 * LogCasePage — State-of-the-art case logging with interactive map,
 * offline prediction fallback, and PWA offline queueing.
 */

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import apiClient from '../api/client';
import { predictOffline, isOfflinePredictionAvailable } from '../api/offlinePredictor';
import { queueCase, cacheModelParams } from '../api/offlineDb';
import InteractiveMap from '../components/ui/InteractiveMap';
import Toast from '../components/ui/Toast';
import AlertBanner from '../components/ui/AlertBanner';
import { ICONS } from '../constants/icons';
import '../styles/pages.css';

const HURUNGWE_DEFAULT = { lat: -16.50, lng: 29.75 };

const SEVERITY_COLORS = { High: '#e24b4a', Medium: '#ef9f27', Low: '#1d9e75' };

const LogCasePage = ({ onNavigate }) => {
  const [severity, setSeverity] = useState('Low');
  const [notes, setNotes] = useState('');
  const [source, setSource] = useState('mobile-app');

  const [userLocation, setUserLocation] = useState(null);
  const [isCapturingLocation, setIsCapturingLocation] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [locationMode, setLocationMode] = useState('idle'); // idle | gps | manual | test

  const [facilities, setFacilities] = useState([]);
  const [nearbyFacilities, setNearbyFacilities] = useState([]);
  const [selectedFacility, setSelectedFacility] = useState(null);

  const [symptomOptions, setSymptomOptions] = useState([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [symptomSearch, setSymptomSearch] = useState('');

  const [predictionResult, setPredictionResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);

  // Load symptoms and facilities
  useEffect(() => {
    apiClient.getSymptoms()
      .then(s => setSymptomOptions(s))
      .catch(() => setLocationError('Cannot load symptoms. Check backend is running.'));

    apiClient.getFacilities()
      .then(f => setFacilities(f))
      .catch(() => {});

    // Warm up offline predictor
    isOfflinePredictionAvailable().then(setOfflineReady);

    // Cache model params for offline use
    apiClient.getModelParameters()
      .then(params => cacheModelParams(params))
      .catch(() => {});

    // Check connectivity
    apiClient.isOnline()
      .then(online => setIsOffline(!online))
      .catch(() => setIsOffline(true));

    // Try GPS on mount
    requestGpsLocation();
  }, []);

  const loadNearby = async (lat, lng) => {
    try {
      const res = await apiClient.getNearbyFacilities(lat, lng);
      const list = res.data || [];
      setNearbyFacilities(list);
      if (list.length > 0) setSelectedFacility(list[0]);
    } catch {
      setNearbyFacilities([]);
    }
  };

  const requestGpsLocation = () => {
    setLocationError(null);
    setLocationMode('gps');

    if (!navigator.geolocation) {
      setLocationMode('manual');
      setLocationError('GPS not supported. Tap the map to set your location manually.');
      setUserLocation(HURUNGWE_DEFAULT);
      return;
    }

    setIsCapturingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setUserLocation({ lat, lng });
        setLocationMode('gps');
        setIsCapturingLocation(false);
        loadNearby(lat, lng);
      },
      (err) => {
        setIsCapturingLocation(false);
        setLocationMode('manual');
        setLocationError(
          err.code === 1
            ? 'GPS permission denied. Tap the map or drag the pin to set your location.'
            : `GPS error: ${err.message}. Use the map pin to set your location.`
        );
        setUserLocation(HURUNGWE_DEFAULT);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleMapLocationChange = useCallback((lat, lng) => {
    setUserLocation({ lat, lng });
    setLocationMode('manual');
    setLocationError(null);
    loadNearby(lat, lng);
  }, []);

  const useTestLocation = () => {
    setUserLocation(HURUNGWE_DEFAULT);
    setLocationMode('test');
    setLocationError(null);
    loadNearby(HURUNGWE_DEFAULT.lat, HURUNGWE_DEFAULT.lng);
  };

  const filteredSymptoms = useMemo(() => {
    const q = symptomSearch.trim().toLowerCase();
    return symptomOptions
      .filter(s => !selectedSymptoms.includes(s.key))
      .filter(s => !q || s.label.toLowerCase().includes(q) || s.key.includes(q))
      .slice(0, 10);
  }, [symptomOptions, selectedSymptoms, symptomSearch]);

  const getSymptomLabel = (key) =>
    symptomOptions.find(s => s.key === key)?.label || key.replace(/_/g, ' ');

  const addSymptom = (key) => {
    if (!key || selectedSymptoms.includes(key)) return;
    setSelectedSymptoms(prev => [...prev, key]);
    setSymptomSearch('');
    setPredictionResult(null);
  };

  const removeSymptom = (key) => {
    setSelectedSymptoms(prev => prev.filter(s => s !== key));
    setPredictionResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userLocation) { setError('Location is required.'); return; }
    if (selectedSymptoms.length === 0) { setError('Select at least one symptom.'); return; }

    setIsLoading(true);
    setError(null);

    try {
      let result;
      let wasOffline = false;

      // Try online prediction first
      try {
        result = await apiClient.predictDisease({
          symptoms: selectedSymptoms,
          severity,
          lat: userLocation.lat,
          lng: userLocation.lng,
          notes,
          source
        });
        setIsOffline(false);
      } catch (networkErr) {
        // Fall back to offline prediction
        const offlineResult = await predictOffline(selectedSymptoms);
        if (!offlineResult) throw new Error('Offline prediction unavailable. Connect to the server.');

        wasOffline = true;
        setIsOffline(true);

        // Queue the case locally
        const localCase = {
          disease: offlineResult.predictedDisease,
          severity,
          lat: userLocation.lat,
          lng: userLocation.lng,
          notes,
          source: source + '-offline',
          symptoms: selectedSymptoms,
          prediction: offlineResult,
          confidence: offlineResult.confidence,
          topPredictions: offlineResult.topPredictions
        };

        await queueCase(localCase);

        result = {
          data: {
            predictedDisease: offlineResult.predictedDisease,
            confidence: offlineResult.confidence,
            topPredictions: offlineResult.topPredictions
          },
          caseLog: {
            meta: {
              nearestFacility: selectedFacility?.name || 'Queued for sync',
              distanceKm: selectedFacility?.distanceKm,
              nearbyFacilities: nearbyFacilities
            }
          },
          isOffline: true
        };
      }

      setPredictionResult(result);
      setToast({
        type: wasOffline ? 'warning' : 'ok',
        message: wasOffline
          ? `Offline: ${result.data.predictedDisease} predicted. Case queued for sync.`
          : `${result.data.predictedDisease} predicted and logged at ${result.caseLog?.meta?.nearestFacility || 'facility'}`
      });

      setSeverity('Low');
      setNotes('');
      setSource('mobile-app');
      setSelectedSymptoms([]);
    } catch (err) {
      setError(err.message || 'Failed to log case.');
    } finally {
      setIsLoading(false);
    }
  };

  const locationBadge = () => {
    if (isCapturingLocation) return { color: 'var(--color-warning)', label: '⟳ Locating…' };
    if (!userLocation) return { color: 'var(--color-text-muted)', label: 'No location' };
    if (locationMode === 'gps') return { color: 'var(--color-accent)', label: '📡 GPS' };
    if (locationMode === 'manual') return { color: 'var(--color-info)', label: '📍 Manual pin' };
    if (locationMode === 'test') return { color: 'var(--color-warning)', label: '🧪 Test location' };
    return { color: 'var(--color-accent)', label: '📍 Located' };
  };

  const badge = locationBadge();

  return (
    <div className="log-case-page">
      <div className="page-header">
        <h1>{ICONS.logCase} Log New Case</h1>
        {isOffline && (
          <div style={{
            padding: '4px 12px', borderRadius: '999px',
            background: 'hsla(35,85%,55%,0.15)', border: '1px solid hsla(35,85%,55%,0.3)',
            color: 'hsl(35,85%,65%)', fontSize: '12px', fontWeight: 600
          }}>
            ⚡ Offline Mode
          </div>
        )}
      </div>

      {toast && <Toast type={toast.type} message={toast.message} duration={4000} onClose={() => setToast(null)} />}
      {error && <AlertBanner level="critical" title="Validation Error" message={error} onClose={() => setError(null)} />}

      <form onSubmit={handleSubmit}>
        {/* ── LOCATION SECTION ── */}
        <div className="form-section">
          <div className="form-section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{ICONS.location} Location</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11px', color: badge.color, fontWeight: 600 }}>{badge.label}</span>
              {userLocation && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                  {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
                </span>
              )}
            </div>
          </div>

          {locationError && (
            <div style={{
              padding: '10px 14px', borderRadius: '10px', marginBottom: '12px',
              background: 'hsla(35,85%,55%,0.1)', border: '1px solid hsla(35,85%,55%,0.25)',
              color: 'hsl(35,85%,65%)', fontSize: '13px', display: 'flex', gap: '10px', alignItems: 'flex-start'
            }}>
              <span>📍</span>
              <div>
                {locationError}
                <br />
                <span style={{ opacity: 0.8 }}>Tap the map below to place your pin, or use a test location.</span>
              </div>
            </div>
          )}

          {/* Interactive Map */}
          <div style={{ marginBottom: '12px' }}>
            <InteractiveMap
              userLocation={userLocation}
              facilities={facilities}
              selectedFacility={selectedFacility}
              draggable={true}
              height="320px"
              onLocationChange={handleMapLocationChange}
              onFacilityClick={setSelectedFacility}
              showRouteToSelected={Boolean(userLocation && selectedFacility)}
              isLocating={isCapturingLocation}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={requestGpsLocation} disabled={isCapturingLocation || isLoading}>
              {isCapturingLocation ? `${ICONS.spin} Locating…` : `${ICONS.location} Use GPS`}
            </button>
            <button type="button" className="btn btn-secondary" onClick={useTestLocation} disabled={isLoading}>
              🧪 Hurungwe Test
            </button>
          </div>

          {/* Nearby Facility List */}
          {nearbyFacilities.length > 0 && (
            <div className="route-list" style={{ marginTop: '12px' }}>
              {nearbyFacilities.slice(0, 3).map((f, i) => (
                <div
                  key={f.id}
                  className={`route-card ${f.id === selectedFacility?.id ? 'selected' : ''}`}
                  onClick={() => setSelectedFacility(f)}
                  style={{ cursor: 'pointer' }}
                >
                  <div>
                    <div className="route-title">{i === 0 ? '✅' : ICONS.location} {f.name}</div>
                    <div className="route-meta">{f.type} · {f.distanceKm} km · {f.region}</div>
                  </div>
                  {i === 0 && (
                    <span style={{ fontSize: '11px', color: 'var(--color-accent)', fontWeight: 600 }}>Nearest</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── SYMPTOM SECTION ── */}
        <div className="form-section">
          <div className="form-section-title">{ICONS.diseases} Symptoms & Prediction</div>

          <div className="form-group">
            <label htmlFor="symptom-search">Search Symptoms</label>
            <input
              id="symptom-search"
              type="text"
              value={symptomSearch}
              onChange={(e) => setSymptomSearch(e.target.value)}
              placeholder="e.g. fever, cough, chills…"
              disabled={isLoading}
              autoComplete="off"
            />
            {filteredSymptoms.length > 0 && (
              <div className="symptom-suggestions">
                {filteredSymptoms.map(s => (
                  <button key={s.key} type="button" className="symptom-option" onClick={() => addSymptom(s.key)}>
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedSymptoms.length > 0 && (
            <div className="symptom-chips">
              {selectedSymptoms.map(key => (
                <button key={key} type="button" className="symptom-chip" onClick={() => removeSymptom(key)}>
                  {getSymptomLabel(key)} ✕
                </button>
              ))}
            </div>
          )}

          <div className="form-group" style={{ marginTop: '16px' }}>
            <label htmlFor="severity">Severity</label>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {['Low', 'Medium', 'High'].map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeverity(s)}
                  style={{
                    padding: '8px 20px', borderRadius: '8px', border: '2px solid',
                    borderColor: severity === s ? SEVERITY_COLORS[s] : 'var(--color-border)',
                    background: severity === s ? `${SEVERITY_COLORS[s]}22` : 'var(--color-surface-2)',
                    color: severity === s ? SEVERITY_COLORS[s] : 'var(--color-text-muted)',
                    fontWeight: 600, fontSize: '13px', cursor: 'pointer', transition: 'all 0.2s'
                  }}
                >
                  {s === 'High' ? '🔴' : s === 'Medium' ? '🟡' : '🟢'} {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── PREDICTION RESULT ── */}
        {predictionResult && (
          <div className="form-section prediction-result" style={{
            background: predictionResult.isOffline
              ? 'hsla(35,85%,55%,0.08)'
              : 'hsla(161,75%,45%,0.08)',
            border: `1px solid ${predictionResult.isOffline ? 'hsla(35,85%,55%,0.2)' : 'hsla(161,75%,45%,0.2)'}`
          }}>
            <div className="form-section-title">
              {predictionResult.isOffline ? '⚡ Offline Prediction' : '✅ Prediction Logged'}
            </div>
            <div className="prediction-grid">
              <div>
                <div className="stat-label">Predicted Disease</div>
                <div className="stat-value">{predictionResult.data.predictedDisease}</div>
              </div>
              <div>
                <div className="stat-label">Confidence</div>
                <div className="stat-value">{Math.round((predictionResult.data.confidence || 0) * 100)}%</div>
              </div>
              <div>
                <div className="stat-label">Nearest Facility</div>
                <div className="stat-value">{predictionResult.caseLog?.meta?.nearestFacility || '—'}</div>
              </div>
              <div>
                <div className="stat-label">Distance</div>
                <div className="stat-value">{predictionResult.caseLog?.meta?.distanceKm ?? '—'} km</div>
              </div>
            </div>
            {predictionResult.data.topPredictions?.length > 1 && (
              <div style={{ marginTop: '14px' }}>
                <div className="stat-label" style={{ marginBottom: '8px' }}>Differential Diagnoses</div>
                {predictionResult.data.topPredictions.slice(1, 4).map(p => (
                  <div key={p.disease} style={{
                    display: 'flex', justifyContent: 'space-between',
                    padding: '5px 0', borderBottom: '1px solid var(--color-border)',
                    fontSize: '13px', color: 'var(--color-text-muted)'
                  }}>
                    <span>{p.disease}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-primary)' }}>
                      {Math.round(p.confidence * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── NOTES SECTION ── */}
        <div className="form-section">
          <div className="form-section-title">{ICONS.logCase} Additional Details</div>
          <div className="form-group">
            <label htmlFor="notes">Clinical Notes (optional)</label>
            <textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)}
              placeholder="Enter clinical observations…" maxLength={300} rows={3} />
            <div className="help-text">{notes.length}/300</div>
          </div>
          <div className="form-group">
            <label htmlFor="source">Source</label>
            <select id="source" value={source} onChange={e => setSource(e.target.value)}>
              <option value="mobile-app">Mobile App</option>
              <option value="manual-entry">Manual Entry</option>
              <option value="community-chw">Community CHW Report</option>
            </select>
          </div>
        </div>

        {/* ── ACTIONS ── */}
        <div className="form-actions case-action-dock">
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('dashboard')} disabled={isLoading}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!userLocation || selectedSymptoms.length === 0 || isLoading}
          >
            {isLoading ? (
              <><span style={{ animation: 'spin 0.8s linear infinite', display: 'inline-block' }}>⟳</span> Predicting…</>
            ) : isOffline ? (
              <>⚡ Predict & Queue Offline</>
            ) : (
              <>✅ Predict & Log Case</>
            )}
          </button>
        </div>
      </form>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default LogCasePage;
