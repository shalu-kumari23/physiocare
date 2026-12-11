import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createServiceSchema = z
  .object({
    name: z
      .string({ required_error: "Service name is required" })
      .trim()
      .min(2, "Service name must be at least 2 characters")
      .max(120, "Service name cannot exceed 120 characters"),
    description: z.string().trim().max(1500).optional().default(""),
    category: z
      .string({ required_error: "Service category is required" })
      .trim()
      .min(2, "Service category must be at least 2 characters")
      .max(80, "Service category cannot exceed 80 characters"),
    durationMinutes: z.coerce
      .number({ required_error: "Service duration is required" })
      .int("Duration must be a whole number of minutes")
      .min(15, "Duration must be at least 15 minutes")
      .max(240, "Duration cannot exceed 240 minutes"),
    price: z.coerce
      .number({ required_error: "Service price is required" })
      .min(0, "Price cannot be negative")
      .max(100000, "Price exceeds allowed limit"),
    currency: z
      .string()
      .trim()
      .length(3, "Currency must be a 3-letter ISO code")
      .toUpperCase()
      .optional()
      .default("INR"),
    isActive: z.boolean().optional().default(true)
  })
  .strict();

export const updateServiceSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid service ID")
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      description: z.string().trim().max(1500).optional(),
      category: z.string().trim().min(2).max(80).optional(),
      durationMinutes: z.coerce.number().int().min(15).max(240).optional(),
      price: z.coerce.number().min(0).max(100000).optional(),
      currency: z.string().trim().length(3).toUpperCase().optional(),
      isActive: z.boolean().optional()
    })
    .strict()
});

export const serviceIdParamSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid service ID")
  })
});

export const therapistServicesParamSchema = z.object({
  params: z.object({
    therapistId: z.string().regex(objectIdRegex, "Invalid therapist profile ID")
  })
});

export const listServicesQuerySchema = z.object({
  query: z.object({
    category: z.string().trim().max(80).optional(),
    therapistId: z.string().regex(objectIdRegex, "Invalid therapistId").optional(),
    city: z.string().trim().max(100).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20)
  })
});
