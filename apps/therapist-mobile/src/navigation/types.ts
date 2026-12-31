export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
};

export type TherapistTabParamList = {
  Dashboard: undefined;
  Bookings: undefined;
  Availability: undefined;
  Services: undefined;
  Profile: undefined;
};

export type TherapistRootStackParamList = {
  MainTabs: undefined;
  VisitDetail: { bookingId: string };
  EditTherapistProfile: undefined;
  Earnings: undefined;
  Support: undefined;
};
