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

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface City {
  id: string;
  name: string;
  countryCode: string;
  timezone: string;
  currency: string;
  isActive: boolean;
  centerLat: number;
  centerLng: number;
  pricingPlans: CityPricing[];
}

export interface CityPricing {
  id: string;
  cityId: string;
  vehicleType: VehicleType;
  basePrice: string | number;
  pricePerKm: string | number;
  currency: string;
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
  user: User;
  city: City;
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
  payment?: { status: string; amount: string | number } | null;
  updatedAt: string;
}

export interface Analytics {
  totalBookings: number;
  bookingsByStatus: { status: BookingStatus; count: number }[];
  totalRevenue: number;
  activeTechnicians: number;
  averageRating: number | null;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  error?: { message: string; details?: unknown };
}
