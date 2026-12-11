import { z } from "zod";
import { BOOKING_STATUSES } from "../models/Booking.js";
import { VERIFICATION_STATUSES } from "../models/TherapistProfile.js";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const listTherapistsSchema = z.object({
  query: z.object({
    status: z.enum(VERIFICATION_STATUSES).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20)
  })
});

export const listAdminBookingsSchema = z.object({
  query: z.object({
    status: z.enum(BOOKING_STATUSES).optional(),
    therapistId: z.string().regex(objectIdRegex, "Invalid therapistId").optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20)
  })
});

export const therapistIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid therapist profile ID")
  })
});

export const updateVerificationSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid therapist profile ID")
  }),
  body: z
    .object({
      status: z.enum(["under_review", "verified", "rejected"], {
        errorMap: () => ({
          message: "Verification status must be under_review, verified, or rejected"
        })
      }),
      notes: z.string().trim().max(500).optional().default("")
    })
    .strict()
    .superRefine((data, ctx) => {
      if (data.status === "rejected" && !data.notes) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["notes"],
          message: "Verification notes are required when rejecting a therapist profile"
        });
      }
    })
});
