import { api } from '../api/client';
import type {
  DashboardOverview,
  Building,
  Campus,
  BuildingFacility,
  UserSummary,
} from '../types/admin';

/**
 * Admin service for the centralized campus monitoring dashboard.
 *
 * Base URL is configured via api/client.ts (VITE_API_BASE_URL, default /api).
 * Endpoints match the backend blueprints registered at /api and /api/v1.
 */

export const adminService = {
  // ---------- Dashboard overview ----------
  getDashboardOverview: (): Promise<DashboardOverview> =>
    api.get('/admin/dashboard/overview').then((r) => r.data),

  // ---------- Buildings ----------
  getBuildings: (campusId: number, params?: any) =>
    api.get(`/campuses/${campusId}/buildings`, { params }).then((r) => r.data),

  getBuilding: (buildingId: number) =>
    api.get(`/buildings/${buildingId}`).then((r) => r.data),

  createBuilding: (campusId: number, data: any) =>
    api.post(`/campuses/${campusId}/buildings`, data).then((r) => r.data),

  updateBuilding: (buildingId: number, data: any) =>
    api.patch(`/buildings/${buildingId}`, data).then((r) => r.data),

  deleteBuilding: (buildingId: number) =>
    api.delete(`/buildings/${buildingId}`).then((r) => r.data),

  verifyBuilding: (buildingId: number, status: string, rejectionReason?: string) =>
    api
      .patch(`/buildings/${buildingId}/verify`, { status, rejection_reason: rejectionReason })
      .then((r) => r.data),

  // ---------- Floors ----------
  getFloors: (buildingId: number) =>
    api.get(`/buildings/${buildingId}/floors`).then((r) => r.data),

  createFloor: (buildingId: number, data: any) =>
    api.post(`/buildings/${buildingId}/floors`, data).then((r) => r.data),

  updateFloor: (floorId: number, data: any) =>
    api.patch(`/floors/${floorId}`, data).then((r) => r.data),

  deleteFloor: (floorId: number) =>
    api.delete(`/floors/${floorId}`).then((r) => r.data),

  // ---------- Rooms ----------
  getRooms: (floorId: number) =>
    api.get(`/floors/${floorId}/rooms`).then((r) => r.data),

  createRoom: (floorId: number, data: any) =>
    api.post(`/floors/${floorId}/rooms`, data).then((r) => r.data),

  updateRoom: (roomId: number, data: any) =>
    api.patch(`/rooms/${roomId}`, data).then((r) => r.data),

  deleteRoom: (roomId: number) =>
    api.delete(`/rooms/${roomId}`).then((r) => r.data),

  // ---------- Departments ----------
  getDepartments: (campusId: number) =>
    api.get(`/campuses/${campusId}/departments`).then((r) => r.data),

  createDepartment: (campusId: number, data: any) =>
    api.post(`/campuses/${campusId}/departments`, data).then((r) => r.data),

  updateDepartment: (deptId: number, data: any) =>
    api.patch(`/departments/${deptId}`, data).then((r) => r.data),

  deleteDepartment: (deptId: number) =>
    api.delete(`/departments/${deptId}`).then((r) => r.data),

  // ---------- Facilities ----------
  getCampusFacilities: (campusId: number) =>
    api.get(`/campuses/${campusId}/facilities`).then((r) => r.data),

  getBuildingFacilities: (buildingId: number) =>
    api.get(`/buildings/${buildingId}/facilities`).then((r) => r.data),

  createFacility: (data: any) =>
    api.post('/facilities', data).then((r) => r.data),

  updateFacility: (facilityId: number, data: any) =>
    api.patch(`/facilities/${facilityId}`, data).then((r) => r.data),

  deleteFacility: (facilityId: number) =>
    api.delete(`/facilities/${facilityId}`).then((r) => r.data),

  verifyFacility: (facilityId: number, status: string, rejectionReason?: string) =>
    api
      .patch(`/facilities/${facilityId}/verify`, { status, rejection_reason: rejectionReason })
      .then((r) => r.data),

  // ---------- Campuses ----------
  getCampuses: (params?: any) => api.get('/api/campuses/', { params }).then((r) => r.data),

  getCampus: (campusId: number) => api.get(`/api/campuses/${campusId}`).then((r) => r.data),

  // ---------- Analytics ----------
  getAnalyticsOverview: (params?: any) => api.get('/admin/analytics/overview', { params }).then((r) => r.data),
  getNavigationAnalytics: (params?: any) => api.get('/admin/analytics/navigation', { params }).then((r) => r.data),
  recordNavigationEvent: (data: any) => api.post('/analytics/events', data).then((r) => r.data),
};

export type {
  DashboardOverview,
  Building,
  Campus,
  BuildingFacility,
  UserSummary,
};
