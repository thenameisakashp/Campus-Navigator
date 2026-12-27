import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Compass, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { Button } from '../../components/common/Button';

interface GeolocationControlProps {
  onLocationFound: (coords: { lat: number; lng: number; accuracy?: number }) => void;
}

/**
 * Browser geolocation control. Never requests location until the user clicks.
 * Explains why permission is needed, handles denied/unavailable gracefully,
 * and shows loading, success, and error states.
 */
export const GeolocationControl: React.FC<GeolocationControlProps> = ({
  onLocationFound,
}) => {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus('error');
      setErrorMessage('Geolocation is not supported by this browser.');
      return;
    }

    setStatus('loading');
    setErrorMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setStatus('success');
        setErrorMessage(null);
        onLocationFound({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        // Reset to idle after a moment so the user can re-request if needed.
        setTimeout(() => setStatus('idle'), 2500);
      },
      (err) => {
        setStatus('loading' as any); // keep spinner briefly then show error
        setTimeout(() => {
          setStatus('error');
          if (err.code === err.PERMISSION_DENIED) {
            setErrorMessage(
              'Location access was denied. You can still explore the map using search and filters.'
            );
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            setErrorMessage('Location information is unavailable right now.');
          } else if (err.code === err.TIMEOUT) {
            setErrorMessage('The request to get your location timed out.');
          } else {
            setErrorMessage('Unable to retrieve your location.');
          }
        }, 400);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, [onLocationFound]);

  const isLoading = status === 'loading';

  return (
    <div className="flex flex-col items-start space-y-3">
      <Button
        primary
        size="sm"
        onClick={requestLocation}
        disabled={isLoading}
        className="flex items-center gap-2 whitespace-nowrap"
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Compass className="w-4 h-4" />
        )}
        {isLoading ? 'Locating…' : 'My Location'}
      </Button>

      {status === 'success' && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-xs"
        >
          <CheckCircle className="w-4 h-4" />
          <span>Your location is shown on the map</span>
        </motion.div>
      )}

      {status === 'error' && errorMessage && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs"
        >
          <AlertCircle className="w-4 h-4" />
          <span title={errorMessage}>{errorMessage}</span>
        </motion.div>
      )}
    </div>
  );
};
