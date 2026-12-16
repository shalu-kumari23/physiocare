import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MONGODB_URI: z.string().trim().min(1, "MONGODB_URI is required").optional(),
  JWT_SECRET: z
    .string()
    .min(16, "JWT_SECRET must be at least 16 characters long"),
  JWT_EXPIRES_IN: z
    .string()
    .trim()
    .regex(/^\d+(s|m|h|d)?$/, "JWT_EXPIRES_IN must be a valid duration (e.g., 7d, 12h, 3600)")
    .default("7d"),
  CLIENT_URL: z.string().trim().min(1).default("http://localhost:5173")
});

export function validateEnv(source = process.env) {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  const data = parsed.data;

  if (data.NODE_ENV !== "test" && !data.MONGODB_URI) {
    throw new Error(
      "Invalid environment configuration: MONGODB_URI is required outside test mode"
    );
  }

  if (data.NODE_ENV === "production") {
    if (data.JWT_SECRET.length < 32) {
      throw new Error(
        "Invalid environment configuration: JWT_SECRET must be at least 32 characters in production"
      );
    }
    if (data.CLIENT_URL.includes("*")) {
      throw new Error(
        "Invalid environment configuration: wildcard CLIENT_URL is not allowed in production"
      );
    }
  }

  return data;
}

const env = validateEnv();

export default env;
