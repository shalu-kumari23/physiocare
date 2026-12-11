import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required")
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name cannot exceed 100 characters"),
    email: z.string().trim().email("Please enter a valid email address"),
    phone: z
      .string()
      .trim()
      .regex(/^[+\d\s()-]{7,20}$/, "Please enter a valid phone number"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long")
      .max(128, "Password cannot exceed 128 characters")
      .regex(
        /^(?=.*[A-Za-z])(?=.*\d).+$/,
        "Password must contain at least one letter and one number"
      ),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    role: z.enum(["patient", "therapist"], {
      errorMap: () => ({ message: "Please select Patient or Physiotherapist" })
    })
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match"
  });

export const patientProfileSchema = z.object({
  dateOfBirth: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || new Date(val) <= new Date(),
      "Date of birth cannot be in the future"
    ),
  gender: z
    .enum(["female", "male", "non_binary", "prefer_not_to_say", ""])
    .optional(),
  address: z.string().trim().max(300, "Address cannot exceed 300 characters").optional(),
  city: z.string().trim().max(100, "City cannot exceed 100 characters").optional(),
  state: z.string().trim().max(100, "State cannot exceed 100 characters").optional(),
  emergencyContact: z
    .object({
      name: z.string().trim().max(100).optional(),
      relationship: z.string().trim().max(60).optional(),
      phone: z
        .string()
        .trim()
        .regex(/^[+\d\s()-]{7,20}$/, "Emergency phone must be valid")
        .or(z.literal(""))
        .optional()
    })
    .optional(),
  medicalHistory: z
    .string()
    .trim()
    .max(2000, "Medical history cannot exceed 2000 characters")
    .optional()
});

export const therapistProfileSchema = z.object({
  qualification: z.string().trim().max(200).optional(),
  specialization: z.string().trim().max(150).optional(),
  yearsOfExperience: z.coerce
    .number()
    .int("Years of experience must be a whole number")
    .min(0, "Cannot be negative")
    .max(70, "Cannot exceed 70 years"),
  licenseNumber: z.string().trim().max(100).optional(),
  clinicAddress: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  consultationFee: z.coerce
    .number()
    .min(0, "Consultation fee cannot be negative")
    .max(100000, "Consultation fee exceeds allowed range"),
  description: z.string().trim().max(2000).optional()
});

export const serviceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Service name must be at least 2 characters")
    .max(120, "Service name cannot exceed 120 characters"),
  category: z
    .string()
    .trim()
    .min(2, "Category must be at least 2 characters")
    .max(80, "Category cannot exceed 80 characters"),
  description: z.string().trim().max(1500).optional(),
  durationMinutes: z.coerce
    .number()
    .int("Duration must be a whole number")
    .min(15, "Minimum duration is 15 minutes")
    .max(240, "Maximum duration is 240 minutes"),
  price: z.coerce
    .number()
    .min(0, "Price cannot be negative")
    .max(100000, "Price exceeds allowed limit"),
  currency: z
    .string()
    .trim()
    .length(3, "Use a 3-letter ISO currency code (e.g. INR, USD)")
    .toUpperCase()
});

export const availabilitySchema = z
  .object({
    dayOfWeek: z.coerce.number().int().min(0).max(6),
    startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Use HH:mm format"),
    endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Use HH:mm format"),
    slotDurationMinutes: z.coerce.number().int().min(15).max(240),
    bufferMinutes: z.coerce.number().int().min(0).max(120),
    timezone: z.string().trim().min(1, "Timezone is required")
  })
  .refine((data) => data.endTime > data.startTime, {
    path: ["endTime"],
    message: "End time must be after start time"
  });

export const blockedDateSchema = z
  .object({
    startDateTime: z.string().min(1, "Start date & time is required"),
    endDateTime: z.string().min(1, "End date & time is required"),
    reason: z.string().trim().max(300).optional()
  })
  .refine(
    (data) => new Date(data.endDateTime) > new Date(data.startDateTime),
    {
      path: ["endDateTime"],
      message: "End date & time must be strictly after start date & time"
    }
  );
