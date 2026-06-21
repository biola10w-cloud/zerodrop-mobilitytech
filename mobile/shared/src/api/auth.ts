import { apiClient } from './client';
import type { ApiEnvelope, AuthTokens, User, UserRole } from '../types';

interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  cityId?: string;
  languageCode?: string;
}

interface LoginPayload {
  email: string;
  password: string;
}

type AuthResponse = ApiEnvelope<{ user: User } & AuthTokens>;

export const authApi = {
  register: (payload: RegisterPayload) =>
    apiClient.post<AuthResponse>('/auth/register', payload).then((r) => r.data.data),

  login: (payload: LoginPayload) =>
    apiClient.post<AuthResponse>('/auth/login', payload).then((r) => r.data.data),

  logout: (refreshToken: string) => apiClient.post('/auth/logout', { refreshToken }),
};
