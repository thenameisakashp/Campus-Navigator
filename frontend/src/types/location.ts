export interface Location {
  id: number;
  name: string;
  description: string;
  category: string;
  category_id: number;
  latitude: number;
  longitude: number;
  address: string | null;
  opening_hours: string | null;
  facilities: string[];
}

export interface UserLocation {
  lat: number;
  lng: number;
  accuracy?: number;
}

export interface MapMarkerProps {
  location: Location;
  isSelected: boolean;
  onClick: (loc: Location) => void;
}
