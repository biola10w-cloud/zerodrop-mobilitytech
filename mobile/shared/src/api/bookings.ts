import { apiClient } from './client';
import type { ApiEnvelope, Booking, BookingStatus, VehicleType } from '../types';

interface CreateBookingPayload {
  cityId: string;
  vehicleType: VehicleType;
  scheduledAt: string; // ISO 8601
  locationLat: number;
  locationLng: number;
  address: string;
}

export const bookingApi = {
  create: (payload: CreateBookingPayload) =>
    apiClient.post<ApiEnvelope<Booking>>('/bookings', payload).then((r) => r.data.data),

  list: () => apiClient.get<ApiEnvelope<Booking[]>>('/bookings').then((r) => r.data.data),

  get: (id: string) => apiClient.get<ApiEnvelope<Booking>>(`/bookings/${id}`).then((r) => r.data.data),

  updateStatus: (id: string, status: BookingStatus) =>
    apiClient.patch<ApiEnvelope<Booking>>(`/bookings/${id}/status`, { status }).then((r) => r.data.data),

  cancel: (id: string) =>
    apiClient.post<ApiEnvelope<Booking>>(`/bookings/${id}/cancel`).then((r) => r.data.data),

  uploadPhoto: (id: string, type: 'before' | 'after', fileUri: string, mimeType: string) => {
    const formData = new FormData();
    // React Native's fetch/FormData accepts this { uri, name, type } shape for file uploads
    formData.append('photo', {
      uri: fileUri,
      name: `${type}.jpg`,
      type: mimeType,
    } as unknown as Blob);

    return apiClient
      .post<ApiEnvelope<Booking>>(`/bookings/${id}/photo/${type}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data.data);
  },

  leaveReview: (id: string, rating: number, comment?: string) =>
    apiClient.post(`/bookings/${id}/review`, { rating, comment }),

  createPaymentIntent: (bookingId: string) =>
    apiClient
      .post<ApiEnvelope<{ clientSecret: string; paymentIntentId: string }>>(`/payments/${bookingId}/intent`)
      .then((r) => r.data.data),
};
