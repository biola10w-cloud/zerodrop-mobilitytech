import { apiClient } from './client';
import type { ApiEnvelope, Language } from '../types';

export const languageApi = {
  list: () => apiClient.get<ApiEnvelope<Language[]>>('/languages').then((r) => r.data.data),
};
