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

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: string;
}

export interface VerificationHistoryEntry {
  status: VerificationStatus;
  notes?: string;
  changedBy: string;
  changedAt: string;
}

export interface TherapistProfile {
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
  qualification?: string;
  specialization?: string;
  yearsOfExperience?: number;
  licenseNumber?: string;
  clinicAddress?: string;
  city?: string;
  state?: string;
  consultationFee?: number;
  description?: string;
  verificationStatus: VerificationStatus;
  verificationNotes?: string;
  verifiedAt?: string | null;
  verificationHistory?: VerificationHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PhysioService {
  _id: string;
  therapist: string;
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

export interface BlockedDateRange {
  _id: string;
  therapist: string;
  startDateTime: string;
  endDateTime: string;
  reason?: string;
}

export interface BookingStatusHistoryEntry {
  status: BookingStatus;
  changedBy: string;
  note?: string;
  changedAt: string;
}

export interface Booking {
  _id: string;
  patient: {
    _id: string;
    fullName: string;
    email?: string;
    phone?: string;
  };
  therapist: string | TherapistProfile;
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
}
