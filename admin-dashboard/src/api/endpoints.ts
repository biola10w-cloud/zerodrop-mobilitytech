import { apiClient } from './client';
import type {
  ApiEnvelope,
  Analytics,
  Booking,
  City,
  CityPricing,
  TechnicianProfile,
  User,
  VehicleType,
} from '../types';

export const authApi = {
  login: (email: string, password: string) =>
    apiClient
      .post<ApiEnvelope<{ user: User; accessToken: string; refreshToken: string }>>('/auth/login', {
        email,
        password,
      })
      .then((r) => r.data.data),
};

export const adminApi = {
  analytics: (params?: { cityId?: string; from?: string; to?: string }) =>
    apiClient.get<ApiEnvelope<Analytics>>('/admin/analytics', { params }).then((r) => r.data.data),

  qualityQueue: () => apiClient.get<ApiEnvelope<Booking[]>>('/admin/quality-queue').then((r) => r.data.data),

  disputes: () => apiClient.get<ApiEnvelope<Booking[]>>('/admin/disputes').then((r) => r.data.data),
};

export const cityApi = {
  list: () => apiClient.get<ApiEnvelope<City[]>>('/cities').then((r) => r.data.data),

  create: (payload: {
    name: string;
    countryCode: string;
    timezone: string;
    currency: string;
    centerLat: number;
    centerLng: number;
  }) => apiClient.post<ApiEnvelope<City>>('/cities', payload).then((r) => r.data.data),

  setPricing: (
    cityId: string,
    payload: { vehicleType: VehicleType; basePrice: number; pricePerKm: number; currency: string }
  ) => apiClient.put<ApiEnvelope<CityPricing>>(`/cities/${cityId}/pricing`, payload).then((r) => r.data.data),
};

export const technicianApi = {
  list: (cityId?: string) =>
    apiClient
      .get<ApiEnvelope<TechnicianProfile[]>>('/technicians', { params: cityId ? { cityId } : undefined })
      .then((r) => r.data.data),
};

export const bookingApi = {
  list: () => apiClient.get<ApiEnvelope<Booking[]>>('/bookings').then((r) => r.data.data),

  updateStatus: (id: string, status: Booking['status']) =>
    apiClient.patch<ApiEnvelope<Booking>>(`/bookings/${id}/status`, { status }).then((r) => r.data.data),
};
