import React, { useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, MapPin, X, Compass } from 'lucide-react';
import { type Location } from '@/types/location';

interface SearchFiltersProps {
  search: string;
  setSearch: (v: string) => void;
  selectedCategory: string;
  setSelectedCategory: (v: string) => void;
  categories: string[];
  filteredCount: number;
  totalCount: number;
  onClear: () => void;
  onFocusLocation: (loc: Location) => void;
  results: Location[];
}

/**
 * Search bar + category pills. Emits filtered results up to the parent so the
 * map markers stay in sync. Includes clear-search and empty-result states.
 */
export const SearchFilters: React.FC<SearchFiltersProps> = ({
  search,
  setSearch,
  selectedCategory,
  setSelectedCategory,
  categories,
  filteredCount,
  totalCount,
  onClear,
  onFocusLocation,
  results,
}) => {
  const handleClear = useCallback(() => {
    setSearch('');
    onClear();
  }, [setSearch, onClear]);

  const handleResultClick = useCallback(
    (loc: Location) => {
      onFocusLocation(loc);
    },
    [onFocusLocation]
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Interactive Campus Map</h1>
          <p className="text-gray-400 text-sm mt-1">
            Discover buildings, departments, labs, libraries, hostels, and more across campus.
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <div className="relative flex-grow md:w-96">
            <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search buildings, departments, libraries..."
              className="w-full bg-navy-950 border border-white/10 rounded-xl px-4 py-2.5 pl-10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
            />
            {search ? (
              <button
                onClick={handleClear}
                className="absolute right-3 top-3.5 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-4">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/20'
                : 'bg-navy-950 border border-white/10 text-gray-300 hover:text-white hover:border-white/20'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results count / empty state */}
      {filteredCount === 0 && totalCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center space-x-2 text-sm text-gray-500"
        >
          <MapPin className="w-4 h-4" />
          <span>No locations match your search and filters.</span>
        </motion.div>
      )}
      {filteredCount > 0 && (
        <div className="flex items-center space-x-2 text-sm text-gray-400">
          <Compass className="w-4 h-4" />
          <span>{filteredCount} of {totalCount} locations</span>
        </div>
      )}

      {/* Quick-focus result chips (compact, scrollable) */}
      {results.length > 0 && results.length <= 12 && (
        <div className="flex flex-wrap gap-2">
          {results.map((loc) => (
            <button
              key={loc.id}
              onClick={() => handleResultClick(loc)}
              className="flex items-center space-x-2 px-3 py-2 rounded-xl bg-navy-900 border border-white/5 text-sm text-gray-300 hover:bg-white/5 hover:text-white hover:border-white/20 transition-all whitespace-nowrap"
            >
              <MapPin className="w-3 h-3 text-cyan-400" />
              {loc.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
