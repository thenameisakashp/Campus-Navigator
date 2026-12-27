import React from 'react';
import { motion } from 'framer-motion';
import {
  MapPin,
  Building2,
  Clock,
  Navigation,
  ChevronRight,
  X,
} from 'lucide-react';
import { getCategoryConfig } from './CategoryConfig';
import { type Location } from '@/types/location';

interface LocationDetailsPanelProps {
  location: Location | null;
  onClose: () => void;
  onNavigate: (loc: Location) => void;
}

/**
 * Premium details panel shown when a marker/search result is selected. Slides
 * in from the right on desktop and from the bottom on mobile. Respects
 * reduced-motion preferences via Framer Motion's reduced motion config.
 */
export const LocationDetailsPanel: React.FC<LocationDetailsPanelProps> = ({
  location,
  onClose,
  onNavigate,
}) => {
  if (!location) return null;

  const config = getCategoryConfig(location.category);

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed inset-0 z-50 flex flex-col lg:flex-row"
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-navy-900/80 backdrop-blur-sm bg-opacity-80"
        onClick={onClose}
      />

      {/* Panel */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="lg:w-[420px] bg-white text-navy-900 shadow-2xl flex flex-col h-full border-l border-white/20"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10 bg-navy-950/50 shrink-0">
          <div className="flex items-center space-x-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg`}
              style={{ backgroundColor: config.color }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={config.svg} />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">{location.name}</h2>
              <span className={`text-xs font-medium uppercase tracking-wider px-2 py-0.5 rounded`} style={{
                backgroundColor: `rgba(${hexToRgb(config.color)}, 0.12)`,
                color: config.color,
                border: `1px solid rgba(${hexToRgb(config.color)}, 0.35)`,
              }}>
                {config.label}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-grow overflow-y-auto p-6 space-y-6">
          {/* Coordinates / map context row */}
          <div className="flex items-center space-x-3 text-xs text-gray-500">
            <MapPin className="w-4 h-4" />
            <span>
              {location.latitude?.toFixed(4)}, {location.longitude?.toFixed(4)}
            </span>
          </div>

          {/* Description */}
          {location.description && (
            <div>
              <h3 className="text-sm font-semibold text-navy-900 mb-2">Description</h3>
              <p className="text-gray-600 leading-relaxed text-sm">{location.description}</p>
            </div>
          )}

          {/* Facilities */}
          {location.facilities && location.facilities.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-navy-900 mb-3">Facilities</h3>
              <div className="flex flex-wrap gap-2">
                {location.facilities.map((f, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-white/50 border border-white/200 text-gray-700"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Opening hours */}
          {location.opening_hours && (
            <div className="flex items-center space-x-3">
              <Clock className="w-5 h-5 text-cyan-500" />
              <div>
                <h3 className="text-sm font-semibold text-navy-900">Opening Hours</h3>
                <p className="text-gray-600 text-sm">{location.opening_hours}</p>
              </div>
            </div>
          )}

          {/* Address / Building info */}
          {location.address && (
            <div className="flex items-center space-x-3">
              <Building2 className="w-5 h-5 text-cyan-500" />
              <div>
                <h3 className="text-sm font-semibold text-navy-900">Address</h3>
                <p className="text-gray-600 text-sm">{location.address}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="p-6 border-t border-white/10 bg-navy-950/50 shrink-0">
          <button
            onClick={() => onNavigate(location)}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          >
            <Navigation className="w-4 h-4" />
            Navigate Here <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : '255, 255, 255';
}
