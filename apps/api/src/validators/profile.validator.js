import { z } from "zod";

const emergencyContactSchema = z
  .object({
    name: z.string().trim().max(100).optional(),
    relationship: z.string().trim().max(60).optional(),
    phone: z
      .string()
      .trim()
      .regex(/^[+\d\s()-]{7,20}$/, "Emergency contact phone must be valid")
      .or(z.literal(""))
      .optional()
  })
  .strict();

export const updatePatientProfileSchema = z
  .object({
    dateOfBirth: z
      .union([z.string().trim(), z.date(), z.null()])
      .optional()
      .transform((val, ctx) => {
        if (val === undefined || val === null || val === "") {
          return val === "" ? null : val;
        }
        const parsed = new Date(val);
        if (Number.isNaN(parsed.getTime())) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Invalid dateOfBirth format"
          });
          return z.NEVER;
        }
        if (parsed > new Date()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "dateOfBirth cannot be in the future"
          });
          return z.NEVER;
        }
        return parsed;
      }),
    gender: z
      .enum(["female", "male", "non_binary", "prefer_not_to_say"])
      .optional(),
    address: z.string().trim().max(300).optional(),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    emergencyContact: emergencyContactSchema.optional(),
    medicalHistory: z.string().trim().max(2000).optional()
  })
  .strict();

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const listPublicTherapistsSchema = z.object({
  query: z.object({
    search: z.string().trim().max(100).optional(),
    city: z.string().trim().max(100).optional(),
    specialization: z.string().trim().max(150).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20)
  })
});

export const publicTherapistIdSchema = z.object({
  params: z.object({
    therapistId: z
      .string()
      .regex(objectIdRegex, "Invalid therapist profile ID")
  })
});

export const updateTherapistProfileSchema = z
  .object({
    qualification: z.string().trim().max(200).optional(),
    specialization: z.string().trim().max(150).optional(),
    yearsOfExperience: z.coerce
      .number()
      .int("Years of experience must be a whole number")
      .min(0, "Years of experience cannot be negative")
      .max(70, "Years of experience seems invalid")
      .optional(),
    licenseNumber: z.string().trim().max(100).optional(),
    clinicAddress: z.string().trim().max(300).optional(),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    consultationFee: z.coerce
      .number()
      .min(0, "Consultation fee cannot be negative")
      .max(100000, "Consultation fee exceeds allowed range")
      .optional(),
    description: z.string().trim().max(2000).optional()
  })
  .strict();
