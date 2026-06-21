import { apiClient } from './client';
import type { ApiEnvelope, City } from '../types';

export const cityApi = {
  list: () => apiClient.get<ApiEnvelope<City[]>>('/cities').then((r) => r.data.data),
};
