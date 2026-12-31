import type { PhysioService, PublicTherapist } from "../types/api";

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
};

export type PatientTabParamList = {
  Home: undefined;
  Explore: { initialTab?: "services" | "therapists"; initialQuery?: string; initialCategory?: string } | undefined;
  Appointments: undefined;
  Profile: undefined;
};

export type PatientRootStackParamList = {
  MainTabs: undefined;
  TherapistDetail: { therapistId: string };
  BookingFlow: {
    therapistId?: string;
    serviceId?: string;
    initialTherapist?: PublicTherapist;
    initialService?: PhysioService;
  } | undefined;
  BookingDetail: { bookingId: string };
  LocationManager: undefined;
  EditProfile: undefined;
  MedicalRecovery: undefined;
  Support: undefined;
};
