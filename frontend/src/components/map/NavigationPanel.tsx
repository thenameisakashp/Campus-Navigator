import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ArrowRight, ArrowLeftRight, X, Navigation, Loader2, AlertCircle, MapPin, Footprints, Clock, Route } from 'lucide-react';
import { type Location } from '@/types/location';
import { api } from '@/api/client';
import { toast } from 'react-hot-toast';

interface RouteStep {
  instruction: string;
  distance: number;
  duration: number;
  maneuver?: string;
  modifier?: string;
  location?: [number, number];
}

interface RouteData {
  distance: number;
  duration: number;
  geometry: { type: string; coordinates: [number, number][] };
  steps: RouteStep[];
}

interface NavLocation {
  id: number;
  name: string;
  category: string;
  latitude: number;
  longitude: number;
}

interface NavigationPanelProps {
  locations: Location[];
  userLocation: { lat: number; lng: number } | null;
  onRouteGenerated: (route: RouteData | null, start: { lat: number; lng: number } | null, end: { lat: number; lng: number } | null) => void;
  onClearRoute: () => void;
  selectedStart: Location | null;
  selectedEnd: Location | null;
  setSelectedStart: (l: Location | null) => void;
  setSelectedEnd: (l: Location | null) => void;
}

const formatDistance = (m: number) => m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2)} km`;
const formatDuration = (s: number) => {
  const mins = Math.round(s / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const r = mins % 60;
  return r > 0 ? `${h}h ${r}m` : `${h}h`;
};

const maneuverIcon = (type?: string, modifier?: string) => {
  if (type === 'arrive') return '🏁';
  if (type === 'depart') return '🚶';
  if (modifier?.includes('left')) return '↰';
  if (modifier?.includes('right')) return '↱';
  if (modifier?.includes('straight')) return '↑';
  if (modifier?.includes('uturn')) return '↩';
  return '→';
};

export const NavigationPanel: React.FC<NavigationPanelProps> = ({
  locations,
  userLocation,
  onRouteGenerated,
  onClearRoute,
  selectedStart,
  selectedEnd,
  setSelectedStart,
  setSelectedEnd,
}) => {
  const [startQuery, setStartQuery] = useState('');
  const [endQuery, setEndQuery] = useState('');
  const [showStartResults, setShowStartResults] = useState(false);
  const [showEndResults, setShowEndResults] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [route, setRoute] = useState<RouteData | null>(null);
  const [navLocations, setNavLocations] = useState<NavLocation[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const watchRef = useRef<number | null>(null);

  useEffect(() => {
    api.get<NavLocation[]>('/navigation/locations')
      .then((res) => setNavLocations(Array.isArray(res.data) ? res.data : []))
      .catch(() => setNavLocations([]));
  }, []);

  const searchLocations = useCallback((q: string): Location[] => {
    if (!q.trim()) return [];
    const lower = q.toLowerCase();
    return locations.filter((l) =>
      l.name.toLowerCase().includes(lower) || (l.description && l.description.toLowerCase().includes(lower))
    ).slice(0, 8);
  }, [locations]);

  const startResults = searchLocations(startQuery);
  const endResults = searchLocations(endQuery);

  const useCurrentLocation = useCallback(() => {
    if (!userLocation) {
      toast.error('Enable location access first');
      return;
    }
    const loc: Location = {
      id: -1,
      name: 'My Location',
      description: 'Current GPS position',
      category: 'other',
      category_id: 0,
      latitude: userLocation.lat,
      longitude: userLocation.lng,
      address: null,
      opening_hours: null,
      facilities: [],
    };
    setSelectedStart(loc);
    setStartQuery('My Location');
    setShowStartResults(false);
  }, [userLocation, setSelectedStart]);

  const swap = useCallback(() => {
    const s = selectedStart;
    const e = selectedEnd;
    setSelectedStart(e);
    setSelectedEnd(s);
    setStartQuery(e?.name || '');
    setEndQuery(s?.name || '');
  }, [selectedStart, selectedEnd, setSelectedStart, setSelectedEnd]);

  const clearAll = useCallback(() => {
    setSelectedStart(null);
    setSelectedEnd(null);
    setStartQuery('');
    setEndQuery('');
    setRoute(null);
    setError(null);
    onClearRoute();
  }, [setSelectedStart, setSelectedEnd, onClearRoute]);

  const generateRoute = useCallback(async () => {
    if (!selectedStart || !selectedEnd) {
      toast.error('Select both start and destination');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/navigation/route', {
        params: {
          start_lat: selectedStart.latitude,
          start_lng: selectedStart.longitude,
          end_lat: selectedEnd.latitude,
          end_lng: selectedEnd.longitude,
        },
      });
      const data = res.data;
      if (!data.routes || data.routes.length === 0) {
        setError('No route found between the selected points');
        setRoute(null);
        onRouteGenerated(null, null, null);
        return;
      }
      const r = data.routes[0];
      setRoute(r);
      onRouteGenerated(r, { lat: selectedStart.latitude, lng: selectedStart.longitude }, { lat: selectedEnd.latitude, lng: selectedEnd.longitude });
      setExpanded(true);
      toast.success(`Route: ${formatDistance(r.distance)}, ~${formatDuration(r.duration)}`);
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Failed to generate route';
      setError(msg);
      setRoute(null);
      onRouteGenerated(null, null, null);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedStart, selectedEnd, onRouteGenerated]);

  const startNavigation = useCallback(() => {
    if (!route) return;
    setNavigating(true);
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported');
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        // Progress tracking could be added here with real GPS
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) toast.error('Location permission denied');
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    watchRef.current = id;
  }, [route]);

  const endNavigation = useCallback(() => {
    setNavigating(false);
    if (watchRef.current !== null) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (watchRef.current !== null) {
        navigator.geolocation.clearWatch(watchRef.current);
      }
    };
  }, []);

  return (
    <div className="flex flex-col gap-4">
      {/* Route selection card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-navy-950/80 backdrop-blur-xl border border-white/10 rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Route className="w-4 h-4 text-cyan-400" />
            Campus Navigation
          </h3>
          {(selectedStart || selectedEnd) && (
            <button onClick={clearAll} className="text-xs text-gray-400 hover:text-white transition-colors">
              Clear
            </button>
          )}
        </div>

        {/* Start field */}
        <div className="relative">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-400 shrink-0" />
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={startQuery}
                onChange={(e) => { setStartQuery(e.target.value); setShowStartResults(true); setSelectedStart(null); }}
                onFocus={() => setShowStartResults(true)}
                placeholder="Choose starting point…"
                className="w-full bg-navy-900 border border-white/10 rounded-xl px-4 py-2 pl-10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
              />
              {startQuery && (
                <button onClick={() => { setStartQuery(''); setSelectedStart(null); }} className="absolute right-3 top-2.5 text-gray-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              onClick={useCurrentLocation}
              title="Use my location"
              className="p-2 rounded-xl bg-navy-900 border border-white/10 text-cyan-400 hover:bg-white/5 transition-colors"
            >
              <Navigation className="w-4 h-4" />
            </button>
          </div>
          {showStartResults && startResults.length > 0 && (
            <div className="absolute z-50 left-0 right-0 mt-1 bg-navy-950 border border-white/10 rounded-xl shadow-xl max-h-48 overflow-y-auto">
              {startResults.map((l) => (
                <button
                  key={l.id}
                  onClick={() => { setSelectedStart(l); setStartQuery(l.name); setShowStartResults(false); }}
                  className="w-full text-left px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors flex items-center gap-2"
                >
                  <MapPin className="w-3 h-3 text-cyan-400" /> {l.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Swap button */}
        <div className="flex justify-center">
          <button
            onClick={swap}
            disabled={!selectedStart && !selectedEnd}
            className="p-1.5 rounded-full bg-navy-900 border border-white/10 text-gray-400 hover:text-cyan-400 hover:border-cyan-400/30 transition-colors disabled:opacity-30"
            title="Swap start and destination"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        {/* End field */}
        <div className="relative">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-400 shrink-0" />
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={endQuery}
                onChange={(e) => { setEndQuery(e.target.value); setShowEndResults(true); setSelectedEnd(null); }}
                onFocus={() => setShowEndResults(true)}
                placeholder="Choose destination…"
                className="w-full bg-navy-900 border border-white/10 rounded-xl px-4 py-2 pl-10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
              />
              {endQuery && (
                <button onClick={() => { setEndQuery(''); setSelectedEnd(null); }} className="absolute right-3 top-2.5 text-gray-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
          {showEndResults && endResults.length > 0 && (
            <div className="absolute z-50 left-0 right-0 mt-1 bg-navy-950 border border-white/10 rounded-xl shadow-xl max-h-48 overflow-y-auto">
              {endResults.map((l) => (
                <button
                  key={l.id}
                  onClick={() => { setSelectedEnd(l); setEndQuery(l.name); setShowEndResults(false); }}
                  className="w-full text-left px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors flex items-center gap-2"
                >
                  <MapPin className="w-3 h-3 text-red-400" /> {l.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Generate button */}
        <button
          onClick={generateRoute}
          disabled={!selectedStart || !selectedEnd || loading}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-medium text-sm hover:shadow-lg hover:shadow-blue-500/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Footprints className="w-4 h-4" />}
          {loading ? 'Calculating route…' : 'Get Walking Route'}
        </button>

        {error && (
          <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
      </motion.div>

      {/* Route summary + directions */}
      <AnimatePresence>
        {route && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="bg-navy-950/80 backdrop-blur-xl border border-white/10 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Footprints className="w-4 h-4 text-cyan-400" />
                Route Summary
              </h3>
              <div className="flex items-center gap-2">
                {navigating ? (
                  <button onClick={endNavigation} className="text-xs px-2 py-1 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">
                    End Nav
                  </button>
                ) : (
                  <button onClick={startNavigation} className="text-xs px-2 py-1 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors">
                    Start Nav
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-navy-900 rounded-xl p-3 text-center">
                <div className="text-xs text-gray-400 mb-1">Distance</div>
                <div className="text-lg font-bold text-white">{formatDistance(route.distance)}</div>
              </div>
              <div className="bg-navy-900 rounded-xl p-3 text-center">
                <div className="text-xs text-gray-400 mb-1">Est. Time</div>
                <div className="text-lg font-bold text-cyan-400">{formatDuration(route.duration)}</div>
              </div>
            </div>

            {/* Directions toggle */}
            <button
              onClick={() => setExpanded((v) => !v)}
              className="w-full text-xs text-gray-400 hover:text-white transition-colors flex items-center justify-center gap-1"
            >
              {expanded ? 'Hide' : 'Show'} Directions ({route.steps.length} steps)
            </button>

            <AnimatePresence>
              {expanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {route.steps.map((step, i) => (
                      <div key={i} className="flex items-start gap-3 text-sm bg-navy-900/50 rounded-lg px-3 py-2">
                        <span className="text-lg leading-none mt-0.5">{maneuverIcon(step.maneuver, step.modifier)}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-gray-200 truncate">{step.instruction || 'Continue'}</div>
                          <div className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                            <span>{formatDistance(step.distance)}</span>
                            <span>·</span>
                            <Clock className="w-3 h-3" />
                            <span>{formatDuration(step.duration)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
PYEOF
echo done