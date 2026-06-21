import { apiClient } from './client';
import type { ApiEnvelope, TechnicianProfile } from '../types';

interface EarningsResponse {
  total: number;
  pending: number;
  jobsCompleted: number;
  history: Array<{ id: string; amount: string | number; payoutStatus: string; createdAt: string }>;
}

interface OptimizedRoute {
  orderedBookingIds: string[];
  totalDistanceKm: number;
  legDistancesKm: number[];
}

export const technicianApi = {
  setAvailability: (isAvailable: boolean) =>
    apiClient
      .patch<ApiEnvelope<TechnicianProfile>>('/technicians/availability', { isAvailable })
      .then((r) => r.data.data),

  updateLocation: (lat: number, lng: number) =>
    apiClient
      .patch<ApiEnvelope<TechnicianProfile>>('/technicians/location', { lat, lng })
      .then((r) => r.data.data),

  getEarnings: () =>
    apiClient.get<ApiEnvelope<EarningsResponse>>('/technicians/earnings').then((r) => r.data.data),

  getTodayRoute: () =>
    apiClient.get<ApiEnvelope<OptimizedRoute>>('/technicians/route/today').then((r) => r.data.data),
};
