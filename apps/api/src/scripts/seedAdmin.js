import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import bcrypt from "bcrypt";
import { z } from "zod";
import { connectDB, disconnectDB } from "../config/db.js";
import env from "../config/env.js";
import User from "../models/User.js";

const adminInputSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{7,20}$/, "Valid phone number is required"),
  password: z
    .string()
    .min(10, "Admin password must be at least 10 characters")
    .regex(
      /^(?=.*[A-Za-z])(?=.*\d).+$/,
      "Admin password must include letters and numbers"
    )
});

async function promptAdminDetails() {
  const rl = createInterface({ input, output });
  try {
    const fullName =
      process.env.ADMIN_FULL_NAME || (await rl.question("Admin full name: "));
    const email = process.env.ADMIN_EMAIL || (await rl.question("Admin email: "));
    const phone = process.env.ADMIN_PHONE || (await rl.question("Admin phone: "));
    const password =
      process.env.ADMIN_PASSWORD ||
      (await rl.question("Admin password (min 10 chars, letters + numbers): "));

    return { fullName, email, phone, password };
  } finally {
    rl.close();
  }
}

async function seedAdmin() {
  if (env.NODE_ENV !== "development") {
    console.error("Refused: seedAdmin is strictly restricted to development mode.");
    process.exit(1);
  }

  const rawDetails = await promptAdminDetails();
  const parsed = adminInputSchema.safeParse(rawDetails);

  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    console.error("Invalid admin input:", issues.join("; "));
    process.exit(1);
  }

  await connectDB();

  try {
    const existingAdmin = await User.findOne({ role: "admin" });
    if (existingAdmin) {
      console.log(`An admin account already exists (${existingAdmin.email}). No changes made.`);
      return;
    }

    const existingEmail = await User.findOne({ email: parsed.data.email });
    if (existingEmail) {
      console.error("A user with this email already exists.");
      process.exitCode = 1;
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const admin = await User.create({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      passwordHash,
      role: "admin"
    });

    console.log(`Development admin provisioned: ${admin.email} (${admin._id})`);
  } finally {
    await disconnectDB();
  }
}

seedAdmin().catch((err) => {
  console.error("Failed to provision admin:", err.message);
  process.exit(1);
});
