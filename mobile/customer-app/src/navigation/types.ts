export type OnboardingStackParamList = {
  CountrySelect: undefined;
  CitySelect: { countryCode: string };
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type AppStackParamList = {
  Home: undefined;
  BookingTracking: { bookingId: string };
  Chat: { bookingId: string };
  History: undefined;
  Profile: undefined;
};

export type RootStackParamList = OnboardingStackParamList & AuthStackParamList & AppStackParamList;
