import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Footer } from '../../components/layout/Footer';
import { api } from '../../api/client';
import { CampusMap } from '../../components/map/CampusMap';
import { SearchFilters } from '../../components/map/SearchFilters';
import { LocationDetailsPanel } from '../../components/map/LocationDetailsPanel';
import { GeolocationControl } from '../../components/map/GeolocationControl';
import { NavigationPanel } from '../../components/map/NavigationPanel';
import { MapPin, X, Minimize2, Maximize2, Loader2, AlertCircle, Navigation } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { type Location } from '@/types/location';

const DEFAULT_CENTER: [number, number] = [13.01037, 76.12081];
const DEFAULT_ZOOM = 17;

interface RouteData {
  distance: number;
  duration: number;
  geometry: { type: string; coordinates: [number, number][] };
  steps: any[];
}

export const ExplorePage: React.FC = () => {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeLocation, setActiveLocation] = useState<Location | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>(DEFAULT_CENTER);
  const [mapZoom, setMapZoom] = useState(DEFAULT_ZOOM);
  const [showNav, setShowNav] = useState(false);
  const [routeCoords, setRouteCoords] = useState<[number, number][] | null>(null);
  const [routeStart, setRouteStart] = useState<{ lat: number; lng: number } | null>(null);
  const [routeEnd, setRouteEnd] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedStart, setSelectedStart] = useState<Location | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<Location | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);

  const fetchLocations = useCallback(() => {
    setLoading(true);
    setError(null);
    api.get<Location[]>('/locations')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : [];
        setLocations(data);
        if (data.length > 0) {
          setActiveLocation(data[0]);
        }
      })
      .catch((err) => {
        setError('Failed to load campus locations. Please check your connection and try again.');
        console.error('Failed to fetch locations:', err);
        toast.error('Failed to load campus locations');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  const categorySet = new Set<string>(locations.map((l) => l.category));
  const categories = ['All', ...Array.from(categorySet).sort()];

  const filteredLocations = locations.filter((loc) => {
    const matchesSearch =
      loc.name.toLowerCase().includes(search.toLowerCase()) ||
      (loc.description && loc.description.toLowerCase().includes(search.toLowerCase()));
    const matchesCat =
      selectedCategory === 'All' || loc.category.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCat;
  });

  const handleLocationSelect = useCallback((loc: Location) => {
    setActiveLocation(loc);
  }, []);

  const handleNavigate = useCallback((loc: Location) => {
    setActiveLocation(loc);
    setSelectedEnd(loc);
    setShowNav(true);
    toast.success(`Set ${loc.name} as destination`);
  }, []);

  const handleGeolocationFound = useCallback(
    (coords: { lat: number; lng: number; accuracy?: number }) => {
      setUserLocation({ lat: coords.lat, lng: coords.lng });
      setMapCenter([coords.lat, coords.lng]);
      setMapZoom(15);
      toast.success('Your location is shown on the map');
    },
    []
  );

  const handleRouteGenerated = useCallback((route: RouteData | null, start: { lat: number; lng: number } | null, end: { lat: number; lng: number } | null) => {
    if (!route) {
      setRouteCoords(null);
      setRouteStart(null);
      setRouteEnd(null);
      return;
    }
    const coords = route.geometry?.coordinates?.map(([lng, lat]) => [lat, lng] as [number, number]) || [];
    setRouteCoords(coords);
    setRouteStart(start);
    setRouteEnd(end);
  }, []);

  const handleClearRoute = useCallback(() => {
    setRouteCoords(null);
    setRouteStart(null);
    setRouteEnd(null);
  }, []);

  const toggleFullscreen = useCallback(() => {
    setFullscreen((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.style.overflow = 'hidden';
        document.body.style.overflow = 'hidden';
      } else {
        document.documentElement.style.overflow = '';
        document.body.style.overflow = '';
      }
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, []);

  const hasResults = filteredLocations.length > 0;

  return (
    <div className="min-h-screen bg-navy-900 flex flex-col pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-grow">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Interactive Campus Map</h1>
            <p className="text-gray-400 text-sm mt-1">
              Discover buildings, departments, labs, libraries, hostels, and more across campus.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowNav((v) => !v)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-navy-950 border border-white/10 text-sm text-gray-300 hover:text-white hover:border-white/20 transition-colors"
            >
              <Navigation className="w-4 h-4" />
              <span>{showNav ? 'Hide Navigation' : 'Navigate'}</span>
            </button>
            <button
              onClick={toggleFullscreen}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-navy-950 border border-white/10 text-sm text-gray-300 hover:text-white hover:border-white/20 transition-colors"
            >
              {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span>{fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
            </button>
          </div>
        </div>

        <div
          ref={mapContainerRef}
          className={`relative rounded-3xl border border-white/10 overflow-hidden ${
            fullscreen
              ? 'fixed inset-0 z-50 w-full h-screen bg-navy-900'
              : 'w-full h-[600px] lg:h-[700px]'
          }`}
        >
          {fullscreen && (
            <button
              onClick={toggleFullscreen}
              className="absolute top-4 right-4 z-20 bg-navy-900/90 backdrop-blur-md p-2 rounded-lg text-white hover:bg-white/10 transition-colors"
              aria-label="Exit fullscreen"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="flex flex-col lg:flex-row gap-4 h-full">
            <div
              className={`flex flex-col gap-4 shrink-0 ${
                fullscreen ? 'hidden' : 'lg:w-72'
              }`}
            >
              <SearchFilters
                search={search}
                setSearch={setSearch}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                categories={categories}
                filteredCount={filteredLocations.length}
                totalCount={locations.length}
                onClear={() => {
                  setSearch('');
                  setSelectedCategory('All');
                }}
                onFocusLocation={handleLocationSelect}
                results={filteredLocations}
              />

              <GeolocationControl onLocationFound={handleGeolocationFound} />

              {showNav && (
                <NavigationPanel
                  locations={locations}
                  userLocation={userLocation}
                  onRouteGenerated={handleRouteGenerated}
                  onClearRoute={handleClearRoute}
                  selectedStart={selectedStart}
                  selectedEnd={selectedEnd}
                  setSelectedStart={setSelectedStart}
                  setSelectedEnd={setSelectedEnd}
                />
              )}

              <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-white/5">
                <span>OpenStreetMap</span>
                <span>© contributors</span>
              </div>
            </div>

            <div className="flex-grow relative bg-navy-900 min-h-0">
              {loading ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy-900/90 z-10">
                  <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mb-3" />
                  <p className="text-sm text-gray-400">Loading campus map…</p>
                </div>
              ) : error && !hasResults ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy-900/90 z-10 text-center p-8">
                  <AlertCircle className="w-10 h-10 text-red-400 mb-3" />
                  <h3 className="text-white font-semibold mb-2">Unable to load map</h3>
                  <p className="text-sm text-gray-400 max-w-xs">{error}</p>
                  <button
                    onClick={fetchLocations}
                    className="mt-4 text-sm text-cyan-400 hover:text-white underline"
                  >
                    Try again
                  </button>
                </div>
              ) : !hasResults && locations.length === 0 && !error ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy-900/90 z-10 text-center p-8">
                  <MapPin className="w-10 h-10 text-gray-500 mb-3" />
                  <h3 className="text-white font-semibold mb-2">No campus locations yet</h3>
                  <p className="text-sm text-gray-400 max-w-xs">
                    The campus directory is empty. Ask your administrator to add locations.
                  </p>
                </div>
              ) : (
                <CampusMap
                  locations={filteredLocations}
                  selectedLocation={activeLocation}
                  onLocationSelect={handleLocationSelect}
                  userLocation={userLocation}
                  center={mapCenter}
                  zoom={mapZoom}
                  routeCoords={routeCoords}
                  routeStart={routeStart}
                  routeEnd={routeEnd}
                />
              )}
            </div>
          </div>
        </div>

        {activeLocation && (
          <LocationDetailsPanel
            location={activeLocation}
            onClose={() => setActiveLocation(null)}
            onNavigate={handleNavigate}
          />
        )}
      </div>
      <Footer />
    </div>
  );
};