import { forwardRef } from 'react';
import { Marker as LeafletMarker, useMap } from 'react-leaflet';
import { getCategoryConfig } from './CategoryConfig';
import { type Location } from '@/types/location';
import L from 'leaflet';

interface AnimatedMarkerProps {
  location: Location;
  isSelected: boolean;
  onClick: (loc: Location) => void;
  pulse: boolean;
}

export const AnimatedMarker = forwardRef<HTMLDivElement, AnimatedMarkerProps>(
  ({ location, isSelected, onClick, pulse }, ref) => {
    const config = getCategoryConfig(location.category);
    const map = useMap();

    const handleClick = () => {
      onClick(location);
      map.flyTo(L.latLng([location.latitude, location.longitude]), map.getZoom(), {
        duration: 1.2,
      });
    };

    const position: [number, number] = [location.latitude, location.longitude];

    return (
      <LeafletMarker
        position={position}
        eventHandlers={{ click: handleClick }}
      >
        <div
          ref={ref}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            transform: 'translate(-12px, -20px)',
          }}
        >
          <div
            className="relative flex items-center justify-center"
            style={{
              width: 24,
              height: 24,
              transform: `scale(${isSelected || pulse ? 1.12 : 1})`,
              transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background:
                  isSelected || pulse
                    ? `rgba(${hexToRgb(config.color)}, 0.35)`
                    : `rgba(${hexToRgb(config.color)}, 0.15)`,
                width: 30,
                height: 30,
                filter: 'blur(4px)',
                zIndex: 0,
                transition: 'opacity 0.2s ease',
                opacity: isSelected || pulse ? 1 : 0.6,
              }}
            />
            <div
              className="absolute rounded-full flex items-center justify-center border-2 border-white shadow-lg"
              style={{
                width: 22,
                height: 22,
                backgroundColor: config.color,
                zIndex: 1,
                boxShadow: '0 2px 8px rgba(0,0,0,0.35)',
              }}
            >
              <svg
                width="10"
                height="10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ display: 'block' }}
              >
                <path d={config.svg} />
              </svg>
            </div>
            {isSelected || pulse ? (
              <div
                className="absolute inset-0 rounded-full animate-ping"
                style={{
                  border: `2px solid ${config.color}`,
                  opacity: 0,
                  zIndex: 0,
                }}
              />
            ) : null}
          </div>
        </div>
      </LeafletMarker>
    );
  }
);

AnimatedMarker.displayName = 'AnimatedMarker';

function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : '255, 255, 255';
}
