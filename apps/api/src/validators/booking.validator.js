import { z } from "zod";
import { BOOKING_STATUSES } from "../models/Booking.js";
import { isValidTimeZone } from "../utils/timezone.js";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createBookingSchema = z
  .object({
    serviceId: z
      .string({ required_error: "serviceId is required" })
      .regex(objectIdRegex, "Invalid serviceId"),
    therapistId: z
      .string()
      .regex(objectIdRegex, "Invalid therapistId")
      .optional(),
    appointmentStart: z
      .string({ required_error: "appointmentStart is required" })
      .trim()
      .transform((val, ctx) => {
        const parsed = new Date(val);
        if (Number.isNaN(parsed.getTime())) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Invalid appointmentStart ISO datetime"
          });
          return z.NEVER;
        }
        return parsed;
      }),
    timezone: z
      .string()
      .trim()
      .refine(isValidTimeZone, { message: "Invalid IANA timezone identifier" })
      .optional()
      .default("UTC"),
    patientNotes: z.string().trim().max(1000).optional().default("")
  })
  .strict();

export const listMyBookingsQuerySchema = z.object({
  query: z.object({
    status: z.enum(BOOKING_STATUSES).optional(),
    upcoming: z
      .enum(["true", "false"])
      .optional()
      .transform((val) => (val === undefined ? undefined : val === "true")),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20)
  })
});

export const bookingIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid booking ID")
  })
});

export const cancelBookingSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid booking ID")
  }),
  body: z
    .object({
      reason: z.string().trim().max(500).optional().default("")
    })
    .strict()
    .optional()
    .default({})
});

export const confirmBookingSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid booking ID")
  }),
  body: z
    .object({
      note: z.string().trim().max(500).optional().default("")
    })
    .strict()
    .optional()
    .default({})
});

export const updateBookingStatusSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid booking ID")
  }),
  body: z
    .object({
      status: z.enum(["confirmed", "en_route", "in_progress", "completed"], {
        errorMap: () => ({
          message:
            "Status must be one of confirmed, en_route, in_progress, or completed"
        })
      }),
      note: z.string().trim().max(500).optional().default("")
    })
    .strict()
});
