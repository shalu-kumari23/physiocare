import { z } from "zod";
import {
  isValidTimeZone,
  parseDateString,
  parseTimeToMinutes
} from "../utils/timezone.js";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const timeStringSchema = z
  .string()
  .trim()
  .refine((val) => parseTimeToMinutes(val) !== null, {
    message: "Time must be in HH:mm 24-hour format (00:00 - 23:59)"
  });

const timezoneSchema = z
  .string()
  .trim()
  .refine(isValidTimeZone, { message: "Invalid IANA timezone identifier" });

export const createAvailabilitySchema = z
  .object({
    dayOfWeek: z.coerce
      .number({ required_error: "dayOfWeek is required" })
      .int("dayOfWeek must be an integer between 0 and 6")
      .min(0, "dayOfWeek must be between 0 (Sunday) and 6 (Saturday)")
      .max(6, "dayOfWeek must be between 0 (Sunday) and 6 (Saturday)"),
    startTime: timeStringSchema,
    endTime: timeStringSchema,
    slotDurationMinutes: z.coerce.number().int().min(15).max(240).optional().default(60),
    bufferMinutes: z.coerce.number().int().min(0).max(120).optional().default(15),
    timezone: timezoneSchema.optional().default("UTC"),
    isActive: z.boolean().optional().default(true)
  })
  .strict()
  .superRefine((data, ctx) => {
    const startMins = parseTimeToMinutes(data.startTime);
    const endMins = parseTimeToMinutes(data.endTime);
    if (startMins !== null && endMins !== null && endMins <= startMins) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTime"],
        message: "endTime must be strictly after startTime"
      });
    }
  });

export const updateAvailabilitySchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid availability ID")
  }),
  body: z
    .object({
      dayOfWeek: z.coerce.number().int().min(0).max(6).optional(),
      startTime: timeStringSchema.optional(),
      endTime: timeStringSchema.optional(),
      slotDurationMinutes: z.coerce.number().int().min(15).max(240).optional(),
      bufferMinutes: z.coerce.number().int().min(0).max(120).optional(),
      timezone: timezoneSchema.optional(),
      isActive: z.boolean().optional()
    })
    .strict()
});

export const availabilityIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid availability ID")
  })
});

export const therapistAvailabilityParamSchema = z.object({
  params: z.object({
    therapistId: z.string().regex(objectIdRegex, "Invalid therapist profile ID")
  })
});

export const createBlockedDateSchema = z
  .object({
    startDateTime: z
      .string({ required_error: "startDateTime is required" })
      .trim()
      .transform((val, ctx) => {
        const parsed = new Date(val);
        if (Number.isNaN(parsed.getTime())) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Invalid startDateTime format"
          });
          return z.NEVER;
        }
        return parsed;
      }),
    endDateTime: z
      .string({ required_error: "endDateTime is required" })
      .trim()
      .transform((val, ctx) => {
        const parsed = new Date(val);
        if (Number.isNaN(parsed.getTime())) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Invalid endDateTime format"
          });
          return z.NEVER;
        }
        return parsed;
      }),
    reason: z.string().trim().max(300).optional().default("")
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.endDateTime <= data.startDateTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDateTime"],
        message: "endDateTime must be strictly after startDateTime"
      });
    }
  });

export const blockedDateIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid blocked date ID")
  })
});

export const availableSlotsQuerySchema = z.object({
  params: z.object({
    therapistId: z.string().regex(objectIdRegex, "Invalid therapist profile ID")
  }),
  query: z.object({
    date: z
      .string({ required_error: "date query parameter is required" })
      .trim()
      .refine((val) => parseDateString(val) !== null, {
        message: "date must be a valid calendar date in YYYY-MM-DD format"
      }),
    serviceId: z
      .string({ required_error: "serviceId query parameter is required" })
      .regex(objectIdRegex, "Invalid serviceId"),
    timezone: timezoneSchema.optional()
  })
});
