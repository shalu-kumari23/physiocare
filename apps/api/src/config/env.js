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
  JWT_EXPIRES_IN: z.string().trim().min(1).default("7d"),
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

  return data;
}

const env = validateEnv();

export default env;
