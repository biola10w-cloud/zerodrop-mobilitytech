export type OnboardingStackParamList = {
  CountrySelect: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
};

export type AppStackParamList = {
  JobList: undefined;
  JobDetail: { bookingId: string };
  Earnings: undefined;
  Profile: undefined;
};

export type RootStackParamList = OnboardingStackParamList & AuthStackParamList & AppStackParamList;
