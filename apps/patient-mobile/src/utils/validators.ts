import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required")
});

export const patientRegisterSchema = z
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
    confirmPassword: z.string().min(1, "Please confirm your password")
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
    .refine((val) => {
      if (!val) return true;
      const dt = new Date(val);
      return !Number.isNaN(dt.getTime()) && dt <= new Date();
    }, "Date of birth must be a valid past date (YYYY-MM-DD)"),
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

export const addressPresetSchema = z.object({
  label: z.enum(["Home", "Work", "Other"]),
  address: z
    .string()
    .trim()
    .min(3, "Street address must be at least 3 characters")
    .max(300, "Address cannot exceed 300 characters"),
  city: z
    .string()
    .trim()
    .min(2, "City is required")
    .max(100, "City cannot exceed 100 characters"),
  state: z
    .string()
    .trim()
    .min(2, "State is required")
    .max(100, "State cannot exceed 100 characters")
});
