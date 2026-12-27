import React, { useRef, useEffect, useCallback } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { AnimatedMarker } from './AnimatedMarker';
import { type Location } from '@/types/location';
import L from 'leaflet';

interface RouteCoord {
  lat: number;
  lng: number;
}

interface CampusMapProps {
  locations: Location[];
  selectedLocation: Location | null;
  onLocationSelect: (loc: Location) => void;
  userLocation: { lat: number; lng: number } | null;
  center: [number, number];
  zoom: number;
  onMapReady?: (map: L.Map) => void;
  routeCoords?: [number, number][] | null;
  routeStart?: RouteCoord | null;
  routeEnd?: RouteCoord | null;
}

export const CampusMap: React.FC<CampusMapProps> = ({
  locations,
  selectedLocation,
  onLocationSelect,
  userLocation,
  center,
  zoom,
  onMapReady,
  routeCoords,
  routeStart,
  routeEnd,
}) => {
  const mapRef = useRef<L.Map | null>(null);

  const validLocations = useCallback(() => {
    return locations.filter(
      (l) =>
        typeof l.latitude === 'number' &&
        typeof l.longitude === 'number' &&
        Number.isFinite(l.latitude) &&
        Number.isFinite(l.longitude) &&
        l.latitude >= -90 &&
        l.latitude <= 90 &&
        l.longitude >= -180 &&
        l.longitude <= 180
    );
  }, [locations]);

  useEffect(() => {
    if (!mapRef.current || !selectedLocation) return;
    const loc = validLocations().find((l) => l.id === selectedLocation.id);
    if (!loc) return;
    mapRef.current.flyTo(L.latLng([loc.latitude, loc.longitude]), mapRef.current.getZoom(), {
      duration: 1.2,
    });
  }, [selectedLocation, validLocations]);

  useEffect(() => {
    if (!mapRef.current) return;
    if (routeCoords && routeCoords.length > 0) {
      const pts = routeCoords.map(([lat, lng]) => L.latLng(lat, lng));
      const bounds = L.latLngBounds(pts);
      mapRef.current.fitBounds(bounds, { padding: [60, 60], maxZoom: 16 });
      return;
    }
    const pts = validLocations().map((l) => L.latLng([l.latitude, l.longitude]));
    if (pts.length === 0) return;
    const bounds = L.latLngBounds(pts);
    mapRef.current.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
  }, [validLocations, routeCoords]);

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      style={{ height: '100%', width: '100%' }}
      whenReady={() => onMapReady?.(mapRef.current as L.Map)}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />

      {validLocations().map((loc) => (
        <AnimatedMarker
          key={loc.id}
          location={loc}
          isSelected={selectedLocation?.id === loc.id}
          onClick={onLocationSelect}
          pulse={false}
        />
      ))}

      {userLocation && (
        <Marker
          position={[userLocation.lat, userLocation.lng]}
          icon={L.divIcon({
            className: 'custom-user-marker',
            html: `
              <div style="position:relative; width:24px; height:24px;">
                <div style="position:absolute; top:0; left:0; width:30px; height:30px; border-radius:50%; background:rgba(37,99,235,0.35); filter:blur(4px); z-index:0;"></div>
                <div style="position:absolute; top:-2px; left:-2px; width:22px; height:22px; border-radius:50%; background:#2563eb; border:2px solid #fff; box-shadow:0 2px 8px rgba(0,0,0,0.35); z-index:1;"></div>
                <div style="position:absolute; top:0; left:0; width:20px; height:20px; border-radius:50%; border:3px solid rgba(37,99,235,0.4); animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite; z-index:2;"></div>
              </div>
            `,
            iconSize: [24, 24],
            iconAnchor: [12, 24],
          })}
        />
      )}

      {routeCoords && routeCoords.length > 0 && (
        <Polyline positions={routeCoords} color="#22D3EE" weight={5} opacity={0.9} />
      )}

      {routeStart && (
        <Marker
          position={[routeStart.lat, routeStart.lng]}
          icon={L.divIcon({
            className: 'route-start-marker',
            html: `<div style="width:16px;height:16px;border-radius:50%;background:#22c55e;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
            iconSize: [16, 16],
            iconAnchor: [8, 8],
          })}
        />
      )}

      {routeEnd && (
        <Marker
          position={[routeEnd.lat, routeEnd.lng]}
          icon={L.divIcon({
            className: 'route-end-marker',
            html: `<div style="width:16px;height:16px;border-radius:50%;background:#ef4444;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
            iconSize: [16, 16],
            iconAnchor: [8, 8],
          })}
        />
      )}
    </MapContainer>
  );
};
