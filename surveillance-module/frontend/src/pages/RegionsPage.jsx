/**
 * Regions Page
 * Display regional case statistics, live facility map, and route links.
 */

import React, { useEffect, useMemo, useState } from 'react';
import apiClient from '../api/client';
import Spinner from '../components/ui/Spinner';
import AlertBanner from '../components/ui/AlertBanner';
import ProgressBar from '../components/ui/ProgressBar';
import DrillDownDrawer from '../components/ui/DrillDownDrawer';
import { ICONS } from '../constants/icons';
import '../styles/pages.css';

const padding = 8;
const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
const HURUNGWE_TEST_LOCATION = { lat: -16.50, lng: 29.75 };
const ZIMBABWE_BOUNDS = [
  [-22.42, 25.22],
  [-15.55, 33.08]
];
const ZIMBABWE_PROVINCES = [
  { name: 'Matabeleland North', points: [[-18.1, 25.3], [-15.7, 25.6], [-16.2, 28.9], [-18.7, 28.7]] },
  { name: 'Midlands', points: [[-20.0, 28.1], [-18.2, 28.0], [-18.4, 30.8], [-20.3, 30.6]] },
  { name: 'Mashonaland West', points: [[-17.4, 28.0], [-15.7, 28.6], [-16.1, 30.9], [-18.1, 30.2]] },
  { name: 'Mashonaland Central', points: [[-16.7, 30.2], [-15.6, 30.4], [-16.0, 32.4], [-17.5, 31.6]] },
  { name: 'Mashonaland East', points: [[-18.2, 30.7], [-17.1, 31.5], [-17.9, 33.0], [-19.1, 31.9]] },
  { name: 'Manicaland', points: [[-20.2, 31.3], [-18.2, 32.0], [-18.8, 33.0], [-21.2, 32.5]] },
  { name: 'Masvingo', points: [[-22.1, 29.6], [-20.0, 29.8], [-19.8, 32.0], [-21.9, 31.4]] },
  { name: 'Matabeleland South', points: [[-22.2, 25.5], [-19.6, 25.8], [-19.8, 29.4], [-22.0, 29.6]] },
  { name: 'Bulawayo', points: [[-20.3, 28.4], [-20.0, 28.4], [-20.0, 28.8], [-20.3, 28.8]] },
  { name: 'Harare', points: [[-18.1, 30.9], [-17.7, 30.9], [-17.7, 31.3], [-18.1, 31.3]] }
];
let leafletLoadPromise = null;

const loadLeaflet = () => {
  if (window.L) {
    return Promise.resolve(window.L);
  }

  if (leafletLoadPromise) {
    return leafletLoadPromise;
  }

  leafletLoadPromise = new Promise((resolve, reject) => {
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = LEAFLET_CSS;
      document.head.appendChild(link);
    }

    const existingScript = document.querySelector(`script[src="${LEAFLET_JS}"]`);
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.L), { once: true });
      existingScript.addEventListener('error', reject, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = LEAFLET_JS;
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = reject;
    document.body.appendChild(script);
  });

  return leafletLoadPromise;
};

const SatelliteRouteMap = ({
  facilities,
  routeList,
  selectedFacility,
  selectedRouteId,
  userLocation,
  onSelectFacility,
  onRequestLocation,
  isLocating
}) => {
  const containerRef = React.useRef(null);
  const mapRef = React.useRef(null);
  const layerRef = React.useRef(null);
  const [mapError, setMapError] = useState(null);
  const [imageryAvailable, setImageryAvailable] = useState(true);
  const [leafletReady, setLeafletReady] = useState(Boolean(window.L));

  useEffect(() => {
    let cancelled = false;

    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current) {
          return;
        }

        if (!mapRef.current) {
          mapRef.current = L.map(containerRef.current, {
            zoomControl: true,
            attributionControl: false,
            scrollWheelZoom: true
          }).setView([-16.5, 29.75], 11);

          L.control.attribution({ prefix: false }).addTo(mapRef.current);
          const tileLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 19,
            attribution: 'Satellite imagery: Esri'
          });
          tileLayer.on('tileerror', () => {
            setImageryAvailable(false);
            setMapError('Satellite imagery is unavailable. Showing Zimbabwe boundaries, provinces, facilities, and route layer.');
          });
          tileLayer.addTo(mapRef.current);
        }
        setLeafletReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setMapError('Satellite map tiles could not be loaded. Check internet access for imagery tiles.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const L = window.L;
    const map = mapRef.current;
    if (!L || !map) {
      return;
    }

    if (layerRef.current) {
      layerRef.current.remove();
    }

    const layer = L.layerGroup().addTo(map);
    layerRef.current = layer;

    L.rectangle(ZIMBABWE_BOUNDS, {
      color: '#f8fafc',
      weight: 2,
      fillOpacity: imageryAvailable ? 0.02 : 0.08,
      dashArray: '8 6'
    }).addTo(layer);

    ZIMBABWE_PROVINCES.forEach((province) => {
      L.polygon(province.points, {
        color: '#f8fafc',
        weight: 1,
        fillOpacity: imageryAvailable ? 0.015 : 0.06,
        dashArray: '4 4'
      }).bindTooltip(province.name, { sticky: true }).addTo(layer);
    });

    const facilityIcon = (facility) => L.divIcon({
      className: 'leaflet-facility-pin',
      html: `<span>${facility.type === 'Hospital' ? 'H' : '+'}</span>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });

    const userIcon = L.divIcon({
      className: 'leaflet-user-pin',
      html: '<span></span>',
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });

    const bounds = [];

    facilities.forEach((facility) => {
      const position = [facility.coordinates.lat, facility.coordinates.lng];
      bounds.push(position);
      const marker = L.marker(position, { icon: facilityIcon(facility) })
        .bindPopup(`<strong>${facility.name}</strong><br>${facility.type}<br>${facility.region}`)
        .on('click', () => onSelectFacility(facility));
      marker.addTo(layer);
    });

    if (userLocation) {
      const userPosition = [userLocation.lat, userLocation.lng];
      bounds.push(userPosition);
      L.marker(userPosition, { icon: userIcon })
        .bindPopup('<strong>Your location</strong>')
        .addTo(layer);
    }

    if (userLocation && selectedFacility) {
      const route = [
        [userLocation.lat, userLocation.lng],
        [selectedFacility.coordinates.lat, selectedFacility.coordinates.lng]
      ];
      L.polyline(route, {
        color: '#2563eb',
        weight: 6,
        opacity: 0.92,
        lineCap: 'round'
      }).addTo(layer);
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: userLocation ? 15 : 12 });
    }

    if (selectedFacility) {
      map.flyTo([selectedFacility.coordinates.lat, selectedFacility.coordinates.lng], userLocation ? 15 : 16, {
        animate: true,
        duration: 0.8
      });
    }
  }, [facilities, imageryAvailable, leafletReady, onSelectFacility, selectedFacility, selectedRouteId, userLocation]);

  return (
    <div className="professional-map-shell">
      <div className="map-route-card real-map-card">
        <div className="map-route-row">
          <span className="map-blue-dot" />
          <span>Your location</span>
        </div>
        <div className="map-route-divider" />
        <div className="map-route-row">
          <span className="map-red-pin" />
          <span>{selectedFacility?.name || 'Nearest Hurungwe facility'}</span>
        </div>
      </div>

      <div ref={containerRef} className="leaflet-satellite-map" />

      {!leafletReady && (
        <div className="map-fallback-boundaries">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <polygon className="country" points="9,45 17,18 39,10 59,17 83,15 95,41 88,64 66,83 48,77 30,90 13,70" />
            <path d="M17 18 L30 90" />
            <path d="M39 10 L48 77" />
            <path d="M59 17 L66 83" />
            <path d="M9 45 L95 41" />
            <path d="M13 70 L88 64" />
          </svg>
          <div className="fallback-map-title">Zimbabwe province boundary layer</div>
        </div>
      )}

      {mapError && (
        <div className="map-error-banner">{mapError}</div>
      )}

      <button type="button" className="map-layer-button real-map-layer" title="Satellite layer">
        {ICONS.layers || ICONS.regions}
      </button>

      <button type="button" className="map-recenter-button real-map-recenter" onClick={onRequestLocation} title="Recenter on your location">
        {ICONS.location}
      </button>

      <div className="map-drive-sheet">
        <div>
          <div className="map-drive-mode">Drive</div>
          <div className="map-drive-meta">
            {selectedFacility?.distanceKm ? `${selectedFacility.distanceKm} km` : 'Select live location'} | Satellite route
          </div>
        </div>
        <div className="map-drive-actions">
          <button type="button" className="btn btn-primary" onClick={onRequestLocation} disabled={isLocating}>
            {ICONS.location} Start
          </button>
          <button type="button" className="btn btn-secondary">
            {ICONS.add} Stops
          </button>
          <button type="button" className="btn btn-secondary">
            {ICONS.export} Save
          </button>
        </div>
      </div>
    </div>
  );
};

const formatDate = (date) => {
  if (!date) return '--';
  const d = new Date(date);
  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(d);
};

const RegionsPage = () => {
  const [regions, setRegions] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [nearbyFacilities, setNearbyFacilities] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [satelliteFacility, setSatelliteFacility] = useState(null);
  const [satelliteZoom, setSatelliteZoom] = useState(1.8);
  const [drillDown, setDrillDown] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadRegions();
  }, []);

  const loadRegions = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [regionData, facilityData] = await Promise.all([
        apiClient.getRegions(),
        apiClient.getFacilities()
      ]);

      setRegions(regionData || []);
      setFacilities(facilityData || []);
    } catch (err) {
      console.error('Failed to load regions:', err);
      setError(err.message || 'Failed to load regions');
    } finally {
      setIsLoading(false);
    }
  };

  const requestLocation = () => {
    setError(null);

    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser or mobile WebView.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const nextLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };

        setUserLocation(nextLocation);

        try {
          const response = await apiClient.getNearbyFacilities(nextLocation.lat, nextLocation.lng);
          setNearbyFacilities(response.data || []);
          setSelectedRouteId(response.data?.[0]?.id || null);
        } catch (err) {
          console.error('Failed to load nearby routes:', err);
          setError('Location acquired, but nearby facility routes could not be loaded.');
        } finally {
          setIsLocating(false);
        }
      },
      (geoError) => {
        setIsLocating(false);
        setError(`Location error: ${geoError.message}`);
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000
      }
    );
  };

  const useHurungweTestLocation = async () => {
    setUserLocation(HURUNGWE_TEST_LOCATION);
    setError(null);
    try {
      const response = await apiClient.getNearbyFacilities(HURUNGWE_TEST_LOCATION.lat, HURUNGWE_TEST_LOCATION.lng);
      setNearbyFacilities(response.data || []);
      setSelectedRouteId(response.data?.[0]?.id || null);
    } catch (err) {
      setError('Unable to load nearby facilities for the Hurungwe test location.');
    }
  };

  const mapPoints = useMemo(() => {
    const facilityPoints = facilities.map(facility => ({
      id: facility.id,
      label: facility.name,
      type: facility.type,
      region: facility.region,
      lat: facility.coordinates.lat,
      lng: facility.coordinates.lng,
      kind: 'facility'
    }));

    const allPoints = userLocation
      ? [...facilityPoints, { id: 'USER', label: 'Current Location', lat: userLocation.lat, lng: userLocation.lng, kind: 'user' }]
      : facilityPoints;

    const lats = allPoints.map(point => point.lat);
    const lngs = allPoints.map(point => point.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latSpan = Math.max(maxLat - minLat, 0.01);
    const lngSpan = Math.max(maxLng - minLng, 0.01);

    return allPoints.map(point => ({
      ...point,
      x: padding + ((point.lng - minLng) / lngSpan) * (100 - padding * 2),
      y: 100 - padding - ((point.lat - minLat) / latSpan) * (100 - padding * 2)
    }));
  }, [facilities, userLocation]);

  const routeLines = useMemo(() => {
    if (!userLocation || nearbyFacilities.length === 0) {
      return [];
    }

    const userPoint = mapPoints.find(point => point.kind === 'user');
    if (!userPoint) {
      return [];
    }

    return nearbyFacilities
      .map((facility, index) => {
        const facilityPoint = mapPoints.find(point => point.id === facility.id);
        if (!facilityPoint) {
          return null;
        }
        return {
          id: facility.id,
          x1: userPoint.x,
          y1: userPoint.y,
          x2: facilityPoint.x,
          y2: facilityPoint.y,
          primary: facility.id === selectedRouteId || (!selectedRouteId && index === 0)
        };
      })
      .filter(Boolean);
  }, [mapPoints, nearbyFacilities, selectedRouteId, userLocation]);

  const routeList = nearbyFacilities.length > 0 ? nearbyFacilities : facilities;

  const selectedFacility = useMemo(() => (
    routeList.find(facility => facility.id === selectedRouteId) || routeList[0] || null
  ), [routeList, selectedRouteId]);

  const selectedRoutePath = useMemo(() => {
    if (!userLocation || !selectedFacility) {
      return null;
    }

    const userPoint = mapPoints.find(point => point.kind === 'user');
    const facilityPoint = mapPoints.find(point => point.id === selectedFacility.id);
    if (!userPoint || !facilityPoint) {
      return null;
    }

    const midX = (userPoint.x + facilityPoint.x) / 2;
    const midY = (userPoint.y + facilityPoint.y) / 2;
    const bend = userPoint.x < facilityPoint.x ? -9 : 9;
    return `M ${userPoint.x} ${userPoint.y} C ${userPoint.x + bend} ${midY}, ${midX - bend} ${facilityPoint.y}, ${facilityPoint.x} ${facilityPoint.y}`;
  }, [mapPoints, selectedFacility, userLocation]);

  const focusFacility = (facility) => {
    setSelectedRouteId(facility.id);
  };

  const openRegionDrillDown = (region) => {
    setDrillDown({
      kicker: 'Region',
      title: region.region,
      summary: `${region.stats.totalCases} total reports are assigned to ${region.clinicName}. ${region.stats.last7Days} were reported in the last 7 days.`,
      metrics: [
        { label: 'Total cases', value: region.stats.totalCases },
        { label: 'Last 7 days', value: region.stats.last7Days },
        { label: 'Critical alerts', value: region.stats.criticalAlerts },
        { label: 'Warning alerts', value: region.stats.warningAlerts }
      ],
      sections: [
        {
          title: 'Facility',
          items: [
            { label: 'Clinic/Hospital', value: region.clinicName },
            { label: 'Top disease', value: region.stats.topDisease || 'None' },
            { label: 'Last case', value: formatDate(region.stats.lastCaseAt) }
          ]
        }
      ],
      actions: [
        {
          label: 'Focus Facility On Map',
          primary: true,
          onClick: () => {
            const facility = facilities.find(item => item.id === region.id);
            if (facility) focusFacility(facility);
            setDrillDown(null);
          }
        }
      ]
    });
  };

  if (isLoading) {
    return <Spinner fullPage label="Loading regions..." />;
  }

  const maxCases = Math.max(...regions.map(r => r.stats.totalCases), 1);

  return (
    <div className="regions-page">
      <div className="page-header">
        <h1>{ICONS.regions} Regional Analysis</h1>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={requestLocation} disabled={isLocating}>
            {isLocating ? `${ICONS.spin} Locating...` : `${ICONS.location} Use Live Location`}
          </button>
          <button className="btn btn-secondary" onClick={useHurungweTestLocation}>
            {ICONS.location} Test Hurungwe
          </button>
          <button className="btn btn-secondary" onClick={loadRegions}>
            {ICONS.refresh} Refresh
          </button>
        </div>
      </div>

      {error && (
        <AlertBanner
          level="warning"
          title="Map Notice"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      <section className="live-map-section">
        <div className="live-map-panel">
          <SatelliteRouteMap
            facilities={facilities}
            routeList={routeList}
            selectedFacility={selectedFacility}
            selectedRouteId={selectedRouteId}
            userLocation={userLocation}
            onSelectFacility={focusFacility}
            onRequestLocation={requestLocation}
            isLocating={isLocating}
          />
        </div>

        <div className="route-sidebar">
          <div className="route-sidebar-header">
            <div>
              <div className="stat-label">Routing</div>
              <h3>{userLocation ? 'Nearest Facilities' : 'Facility Network'}</h3>
            </div>
            {userLocation && (
              <div className="live-pill">{ICONS.activity} Live</div>
            )}
          </div>

          {userLocation && (
            <div className="route-origin">
              {ICONS.location} {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
            </div>
          )}

          <div className="route-list">
            {routeList.map((facility, index) => {
              const coordinates = facility.coordinates;
              return (
                <div key={facility.id} className={`route-card ${facility.id === selectedRouteId ? 'selected' : ''}`}>
                  <div>
                    <button
                      type="button"
                      className="route-title facility-name-button"
                      onClick={() => focusFacility(facility)}
                      title={`Zoom to ${facility.name} on the satellite map`}
                    >
                      {index === 0 && userLocation ? ICONS.ok : ICONS.location} {facility.name}
                    </button>
                    <div className="route-meta">
                      {facility.type} | {facility.distanceKm ?? 'open'} km | {facility.region}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-small btn-primary"
                    onClick={() => setSelectedRouteId(facility.id)}
                    disabled={!userLocation}
                  >
                    {ICONS.route}
                  </button>
                  {facility.offlineRoute?.steps?.length > 0 && facility.id === selectedRouteId && (
                    <div className="route-steps">
                      {facility.offlineRoute.steps.map(step => (
                        <div key={step}>{step}</div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {regions.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">{ICONS.regions}</div>
            <div className="empty-state-title">No Regions Found</div>
            <div className="empty-state-text">No regional data available yet</div>
          </div>
        </div>
      ) : (
        <div className="regions-grid">
          {regions.map(region => (
            <div
              key={region.id}
              className="region-card interactive-card"
              role="button"
              tabIndex={0}
              onClick={() => openRegionDrillDown(region)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') openRegionDrillDown(region);
              }}
            >
              <div className="region-header">
                <div className="region-name">{region.region}</div>
                <div style={{ fontSize: '16px' }}>
                  {region.stats.criticalAlerts > 0 ? ICONS.critical : region.stats.warningAlerts > 0 ? ICONS.warning : ICONS.ok}
                </div>
              </div>

              <div style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: 'var(--spacing-md)' }}>
                {region.clinicName}
              </div>

              <div className="region-stats">
                <div className="stat-item">
                  <div className="stat-label">Total Cases</div>
                  <div className="stat-value">{region.stats.totalCases}</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">Last 7 Days</div>
                  <div className="stat-value">{region.stats.last7Days}</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">Critical Alerts</div>
                  <div className="stat-value" style={{ color: region.stats.criticalAlerts > 0 ? 'var(--color-critical)' : 'var(--color-text-primary)' }}>
                    {region.stats.criticalAlerts}
                  </div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">Warning Alerts</div>
                  <div className="stat-value" style={{ color: region.stats.warningAlerts > 0 ? 'var(--color-warning)' : 'var(--color-text-primary)' }}>
                    {region.stats.warningAlerts}
                  </div>
                </div>
              </div>

              <div style={{ margin: 'var(--spacing-lg) 0' }}>
                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                  Case Load
                </div>
                <ProgressBar
                  value={region.stats.totalCases}
                  max={maxCases || 100}
                  variant={region.stats.criticalAlerts > 0 ? 'critical' : region.stats.warningAlerts > 0 ? 'warning' : 'primary'}
                  showPercent={false}
                />
              </div>

              {region.stats.topDisease && (
                <div className="region-detail">
                  <div className="stat-label">{ICONS.diseases} Most Common Disease</div>
                  <div className="region-disease">{region.stats.topDisease}</div>
                </div>
              )}

              <div className="region-footer">
                <div>{ICONS.location} Facility Coordinates</div>
                <div className="mono">
                  {region.coordinates.lat.toFixed(4)}, {region.coordinates.lng.toFixed(4)}
                </div>
                {region.stats.lastCaseAt && (
                  <div style={{ marginTop: 'var(--spacing-sm)' }}>
                    <div>{ICONS.activity} Last Case</div>
                    <div>{formatDate(region.stats.lastCaseAt)}</div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <DrillDownDrawer detail={drillDown} onClose={() => setDrillDown(null)} />
    </div>
  );
};

export default RegionsPage;
