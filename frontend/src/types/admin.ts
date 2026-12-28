export interface DashboardUserStats {
  total: number;
  students: number;
  faculty: number;
  admins: number;
  active: number;
  inactive: number;
}

export interface DashboardCampusStats {
  total: number;
  active: number;
  inactive: number;
}

export interface DashboardInfraStats {
  buildings: number;
  floors: number;
  rooms: number;
  departments: number;
  facilities: number;
}

export interface DashboardVerificationStats {
  pending_buildings: number;
  verified_buildings: number;
  rejected_buildings: number;
  pending_facilities: number;
  verified_facilities: number;
  rejected_facilities: number;
}

export interface CampusDistribution {
  campus_id: number;
  name: string;
  short_name: string;
  buildings: number;
  facilities: number;
}

export interface CategoryDistribution {
  category: string;
  count: number;
}

export interface FacilityTypeDistribution {
  type: string;
  count: number;
}

export interface DashboardOverview {
  users: DashboardUserStats;
  campuses: DashboardCampusStats;
  infrastructure: DashboardInfraStats;
  verification: DashboardVerificationStats;
  charts: {
    campus_distribution: CampusDistribution[];
    building_category_distribution: CategoryDistribution[];
    facility_type_distribution: FacilityTypeDistribution[];
  };
}

export interface Building {
  id: number;
  campus_id: number;
  building_name: string;
  building_code?: string;
  description?: string;
  building_category?: string;
  latitude: number;
  longitude: number;
  rooftop_latitude?: number;
  rooftop_longitude?: number;
  address?: string;
  number_of_floors?: number;
  image_url?: string;
  accessibility_information?: string;
  opening_hours?: string;
  verification_status: 'Pending' | 'Verified' | 'Rejected';
  verified_by?: number;
  verified_at?: string;
  rejection_reason?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  created_by?: number;
  floors_count?: number;
  facilities_count?: number;
}

export interface Campus {
  id: number;
  name: string;
  short_name: string;
  is_active: boolean;
  institution_name?: string;
  address?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
}

export interface BuildingFacility {
  id: number;
  campus_id: number;
  building_id?: number;
  floor_id?: number;
  facility_name: string;
  facility_type?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  operating_hours?: string;
  accessibility_information?: string;
  verification_status: 'Pending' | 'Verified' | 'Rejected';
  rejection_reason?: string;
  is_active: boolean;
  created_at?: string;
}

export interface UserSummary {
  id: number;
  username: string;
  email: string;
  full_name?: string;
  role: string;
  is_active: boolean;
}

export interface AnalyticsOverview {
  users: {
    total: number;
    new: number;
    students: number;
    faculty: number;
    admins: number;
    active: number;
    inactive: number;
  };
  campuses: {
    total: number;
    active: number;
    inactive: number;
  };
  buildings: {
    total: number;
    verified: number;
    pending: number;
    rejected: number;
  };
  facilities: {
    total: number;
    verified: number;
    pending: number;
    rejected: number;
  };
  navigation: {
    total_events: number;
  };
}

export interface AnalyticsNavigation {
  top_destinations: { destination: string; count: number }[];
  event_type_counts: { event_type: string; count: number }[];
}

export interface AnalyticsExport {
  download: string;
}