export type UserRole = "patient" | "therapist" | "admin";

export type VerificationStatus =
  | "pending"
  | "under_review"
  | "verified"
  | "rejected";

export type BookingStatus =
  | "requested"
  | "confirmed"
  | "en_route"
  | "in_progress"
  | "completed"
  | "cancelled";

export type GenderOption =
  | "female"
  | "male"
  | "non_binary"
  | "prefer_not_to_say";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface EmergencyContact {
  name?: string;
  relationship?: string;
  phone?: string;
}

export interface PatientProfile {
  _id: string;
  user:
    | string
    | {
        _id: string;
        fullName: string;
        email: string;
        phone: string;
        role: UserRole;
        isActive: boolean;
      };
  dateOfBirth?: string | null;
  gender?: GenderOption;
  address?: string;
  city?: string;
  state?: string;
  emergencyContact?: EmergencyContact;
  medicalHistory?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SavedPatientAddress {
  id: string;
  label: "Home" | "Work" | "Other";
  address: string;
  city: string;
  state: string;
  isDefault?: boolean;
  latitude?: number;
  longitude?: number;
}

export interface PublicTherapist {
  _id: string;
  user?: {
    _id: string;
    fullName: string;
  };
  qualification?: string;
  specialization?: string;
  yearsOfExperience?: number;
  clinicAddress?: string;
  city?: string;
  state?: string;
  consultationFee?: number;
  description?: string;
  verificationStatus: VerificationStatus;
  verifiedAt?: string | null;
}

export interface PhysioService {
  _id: string;
  therapist: PublicTherapist | string;
  name: string;
  description?: string;
  category: string;
  durationMinutes: number;
  price: number;
  currency: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AvailabilityRule {
  _id: string;
  therapist: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  bufferMinutes: number;
  timezone: string;
  isActive: boolean;
}

export interface AvailableSlot {
  startTimeUtc: string;
  endTimeUtc: string;
  startTimeLocal: string;
  endTimeLocal: string;
  dateLocal: string;
  timezone: string;
}

export interface AvailableSlotsResponse {
  therapistId: string;
  serviceId: string;
  date: string;
  timezone: string;
  durationMinutes: number;
  slots: AvailableSlot[];
}

export interface BookingStatusHistoryEntry {
  status: BookingStatus;
  changedBy: string;
  note?: string;
  changedAt: string;
}

export interface Booking {
  _id: string;
  patient:
    | string
    | {
        _id: string;
        fullName: string;
        email?: string;
        phone?: string;
      };
  therapist: PublicTherapist;
  service: string;
  serviceSnapshot: {
    name: string;
    description?: string;
    category: string;
    durationMinutes: number;
    price: number;
    currency: string;
  };
  appointmentStart: string;
  appointmentEnd: string;
  bufferMinutes?: number;
  timezone: string;
  status: BookingStatus;
  patientNotes?: string;
  cancellationReason?: string;
  confirmedAt?: string | null;
  enRouteAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  statusHistory?: BookingStatusHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
