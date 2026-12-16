import { z } from "zod";

export const registerSchema = z.object({
  fullName: z
    .string({ error: "Full name is required" })
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name cannot exceed 100 characters"),
  email: z
    .string({ error: "Email is required" })
    .trim()
    .email("Please provide a valid email address")
    .toLowerCase(),
  phone: z
    .string({ error: "Phone number is required" })
    .trim()
    .regex(/^[+\d\s()-]{7,20}$/, "Please provide a valid phone number"),
  password: z
    .string({ error: "Password is required" })
    .min(8, "Password must be at least 8 characters long")
    .max(128, "Password cannot exceed 128 characters")
    .regex(
      /^(?=.*[A-Za-z])(?=.*\d).+$/,
      "Password must contain at least one letter and one number"
    ),
  role: z.enum(["patient", "therapist"], {
    error: "Role must be either patient or therapist"
  })
});

export const loginSchema = z.object({
  email: z
    .string({ error: "Email is required" })
    .trim()
    .email("Please provide a valid email address")
    .toLowerCase(),
  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required")
});
