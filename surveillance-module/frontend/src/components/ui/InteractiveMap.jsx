/**
 * InteractiveMap.jsx
 * Leaflet-based interactive map with draggable user pin GPS fallback,
 * facility markers, route lines, and satellite imagery.
 */

import React, { useEffect, useRef, useState } from 'react';

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
const DEFAULT_CENTER = [-16.5, 29.75]; // Hurungwe District
const DEFAULT_ZOOM = 12;

let loadPromise = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (loadPromise) return loadPromise;
  loadPromise = new Promise((resolve, reject) => {
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = LEAFLET_CSS;
      document.head.appendChild(link);
    }
    const s = document.createElement('script');
    s.src = LEAFLET_JS;
    s.async = true;
    s.onload = () => resolve(window.L);
    s.onerror = reject;
    document.body.appendChild(s);
  });
  return loadPromise;
}

/**
 * InteractiveMap Props:
 *   userLocation: { lat, lng } | null
 *   facilities: Array<{ id, name, type, region, coordinates: { lat, lng }, distanceKm? }>
 *   selectedFacility: facility object | null
 *   draggable: boolean (allow user pin dragging - for log case page)
 *   height: string (CSS height)
 *   onLocationChange: (lat, lng) => void
 *   onFacilityClick: (facility) => void
 *   showRouteToSelected: boolean
 *   isLocating: boolean
 */
const InteractiveMap = ({
  userLocation = null,
  facilities = [],
  selectedFacility = null,
  draggable = false,
  height = '380px',
  onLocationChange,
  onFacilityClick,
  showRouteToSelected = true,
  isLocating = false
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const userMarkerRef = useRef(null);
  const facilityLayerRef = useRef(null);
  const routeLayerRef = useRef(null);
  const [leafletReady, setLeafletReady] = useState(Boolean(window.L));
  const [mapError, setMapError] = useState(null);

  // Initialize map
  useEffect(() => {
    let cancelled = false;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current) return;
        if (!mapRef.current) {
          mapRef.current = L.map(containerRef.current, {
            zoomControl: true,
            attributionControl: false,
            scrollWheelZoom: true
          }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);

          L.control.attribution({ prefix: false }).addTo(mapRef.current);

          const tile = L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            { maxZoom: 19, attribution: 'Satellite: Esri' }
          );
          tile.on('tileerror', () => {
            // Fallback to OSM
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19,
              attribution: '© OpenStreetMap contributors'
            }).addTo(mapRef.current);
          });
          tile.addTo(mapRef.current);

          // If draggable mode: click on map to place pin
          if (draggable && onLocationChange) {
            mapRef.current.on('click', (e) => {
              const { lat, lng } = e.latlng;
              onLocationChange(lat, lng);
            });
          }
        }
        setLeafletReady(true);
      })
      .catch(() => {
        if (!cancelled) setMapError('Map tiles failed to load. Check internet connection.');
      });
    return () => { cancelled = true; };
  }, [draggable, onLocationChange]);

  // Update user marker when location changes
  useEffect(() => {
    const L = window.L;
    const map = mapRef.current;
    if (!L || !map || !leafletReady) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation) {
      const icon = L.divIcon({
        className: '',
        html: `
          <div style="
            width: 22px; height: 22px;
            background: hsl(161, 75%, 45%);
            border: 3px solid white;
            border-radius: 50%;
            box-shadow: 0 0 0 3px hsla(161,75%,45%,0.35), 0 4px 12px rgba(0,0,0,0.5);
            cursor: ${draggable ? 'grab' : 'default'};
            animation: userPulse 2s ease-in-out infinite;
          "></div>
          <style>
            @keyframes userPulse {
              0%, 100% { box-shadow: 0 0 0 3px hsla(161,75%,45%,0.35), 0 4px 12px rgba(0,0,0,0.5); }
              50% { box-shadow: 0 0 0 8px hsla(161,75%,45%,0.1), 0 4px 12px rgba(0,0,0,0.5); }
            }
          </style>
        `,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });

      const marker = L.marker([userLocation.lat, userLocation.lng], {
        icon,
        draggable: draggable
      })
        .bindPopup('<strong>Your Location</strong><br>Drag to adjust if needed')
        .addTo(map);

      if (draggable && onLocationChange) {
        marker.on('dragend', (e) => {
          const pos = e.target.getLatLng();
          onLocationChange(pos.lat, pos.lng);
        });
      }

      userMarkerRef.current = marker;
      map.setView([userLocation.lat, userLocation.lng], Math.max(map.getZoom(), 13), { animate: true });
    }
  }, [userLocation, leafletReady, draggable, onLocationChange]);

  // Draw facility markers
  useEffect(() => {
    const L = window.L;
    const map = mapRef.current;
    if (!L || !map || !leafletReady) return;

    if (facilityLayerRef.current) {
      facilityLayerRef.current.remove();
      facilityLayerRef.current = null;
    }

    const layer = L.layerGroup().addTo(map);
    facilityLayerRef.current = layer;

    for (const facility of facilities) {
      const isSelected = facility.id === selectedFacility?.id;
      const icon = L.divIcon({
        className: '',
        html: `<div style="
          width: ${isSelected ? 32 : 26}px;
          height: ${isSelected ? 32 : 26}px;
          background: ${isSelected ? 'hsl(161,75%,45%)' : 'hsl(222,24%,25%)'};
          border: 2px solid ${isSelected ? 'white' : 'hsla(0,0%,100%,0.3)'};
          border-radius: 6px;
          display: flex; align-items: center; justify-content: center;
          font-size: ${isSelected ? 14 : 11}px;
          color: white;
          font-weight: 700;
          box-shadow: 0 4px 12px rgba(0,0,0,0.6);
          cursor: pointer;
          transition: all 0.2s;
        ">${facility.type === 'Hospital' ? '🏥' : '+'}</div>`,
        iconSize: [isSelected ? 32 : 26, isSelected ? 32 : 26],
        iconAnchor: [isSelected ? 16 : 13, isSelected ? 16 : 13]
      });

      const marker = L.marker(
        [facility.coordinates.lat, facility.coordinates.lng],
        { icon }
      )
        .bindPopup(`<strong>${facility.name}</strong><br>${facility.type}<br>${facility.region}${facility.distanceKm != null ? `<br>${facility.distanceKm} km away` : ''}`)
        .addTo(layer);

      marker.on('click', () => {
        if (onFacilityClick) onFacilityClick(facility);
      });
    }
  }, [facilities, selectedFacility, leafletReady, onFacilityClick]);

  // Draw route line
  useEffect(() => {
    const L = window.L;
    const map = mapRef.current;
    if (!L || !map || !leafletReady) return;

    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }

    if (showRouteToSelected && userLocation && selectedFacility) {
      const layer = L.layerGroup().addTo(map);
      routeLayerRef.current = layer;

      // Dashed route line
      L.polyline(
        [
          [userLocation.lat, userLocation.lng],
          [selectedFacility.coordinates.lat, selectedFacility.coordinates.lng]
        ],
        {
          color: 'hsl(161, 75%, 45%)',
          weight: 3,
          opacity: 0.85,
          dashArray: '8 5',
          lineCap: 'round'
        }
      ).addTo(layer);
    }
  }, [userLocation, selectedFacility, showRouteToSelected, leafletReady]);

  return (
    <div style={{ position: 'relative', height, borderRadius: '14px', overflow: 'hidden', background: 'hsl(222, 35%, 8%)' }}>
      {/* Loading overlay */}
      {!leafletReady && !mapError && (
        <div style={{
          position: 'absolute', inset: 0, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          background: 'hsl(222, 35%, 8%)', zIndex: 10, flexDirection: 'column', gap: '12px'
        }}>
          <div style={{
            width: 40, height: 40, borderRadius: '50%',
            border: '3px solid hsla(161,75%,45%,0.2)',
            borderTopColor: 'hsl(161,75%,45%)',
            animation: 'spin 0.8s linear infinite'
          }} />
          <span style={{ color: 'hsl(222,12%,60%)', fontSize: '13px' }}>Loading map…</span>
          <style>{`@keyframes spin { to { transform: rotate(360deg); }}`}</style>
        </div>
      )}

      {/* Map container */}
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {/* GPS locating overlay */}
      {isLocating && (
        <div style={{
          position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
          background: 'hsla(222,35%,8%,0.9)', backdropFilter: 'blur(12px)',
          border: '1px solid hsl(161,75%,45%)', borderRadius: '8px',
          padding: '6px 14px', color: 'hsl(161,75%,45%)', fontSize: '12px',
          display: 'flex', alignItems: 'center', gap: '8px', zIndex: 1000
        }}>
          <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span>
          Acquiring GPS…
        </div>
      )}

      {/* Drag hint */}
      {draggable && !userLocation && !isLocating && (
        <div style={{
          position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
          background: 'hsla(222,35%,8%,0.9)', backdropFilter: 'blur(12px)',
          border: '1px solid hsla(0,0%,100%,0.1)', borderRadius: '8px',
          padding: '6px 14px', color: 'hsl(222,12%,75%)', fontSize: '12px',
          zIndex: 1000, whiteSpace: 'nowrap'
        }}>
          📍 Tap the map to set your location
        </div>
      )}

      {/* Error banner */}
      {mapError && (
        <div style={{
          position: 'absolute', bottom: 12, left: 12, right: 12,
          background: 'hsla(0,75%,50%,0.15)', border: '1px solid hsla(0,75%,50%,0.3)',
          borderRadius: '8px', padding: '8px 12px', color: 'hsl(0,75%,65%)', fontSize: '12px',
          zIndex: 1000
        }}>
          ⚠ {mapError}
        </div>
      )}
    </div>
  );
};

export default InteractiveMap;
