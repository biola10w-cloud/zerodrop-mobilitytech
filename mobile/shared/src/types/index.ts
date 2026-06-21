export type UserRole = 'CUSTOMER' | 'TECHNICIAN' | 'ADMIN';

export type BookingStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'EN_ROUTE'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DISPUTED';

export type VehicleType = 'SEDAN' | 'SUV' | 'TRUCK' | 'MOTORCYCLE' | 'VAN';

export interface City {
  id: string;
  name: string;
  countryCode: string;
  timezone: string;
  currency: string;
  centerLat: number;
  centerLng: number;
}

export interface Language {
  id: string;
  code: string;
  name: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  cityId: string | null;
  languageCode: string;
  phone?: string | null;
}

export interface TechnicianProfile {
  id: string;
  userId: string;
  cityId: string;
  isAvailable: boolean;
  currentLat: number | null;
  currentLng: number | null;
  performanceScore: number;
  totalJobsDone: number;
  user?: User;
}

export interface Booking {
  id: string;
  customerId: string;
  technicianId: string | null;
  cityId: string;
  vehicleType: VehicleType;
  status: BookingStatus;
  scheduledAt: string;
  locationLat: number;
  locationLng: number;
  address: string;
  price: string | number;
  currency: string;
  beforePhotoUrl: string | null;
  afterPhotoUrl: string | null;
  technician?: TechnicianProfile;
  customer?: User;
  city?: City;
}

export interface ChatMessage {
  senderId: string;
  message: string;
  at: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  error?: { message: string; details?: unknown };
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
