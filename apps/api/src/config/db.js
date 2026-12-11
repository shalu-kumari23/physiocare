import mongoose from "mongoose";
import env from "./env.js";

mongoose.connection.on("error", (err) => {
  console.error("MongoDB connection error:", err.message);
});

mongoose.connection.on("disconnected", () => {
  if (env.NODE_ENV !== "test") {
    console.warn("MongoDB disconnected.");
  }
});

export async function connectDB(uri = env.MONGODB_URI, { exitOnFailure = true } = {}) {
  if (!uri) {
    const err = new Error("MONGODB_URI is not configured.");
    if (exitOnFailure) {
      console.error("Database connection failed:", err.message);
      process.exit(1);
    }
    throw err;
  }

  try {
    const conn = await mongoose.connect(uri);
    if (env.NODE_ENV !== "test") {
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    }
    return conn;
  } catch (err) {
    console.error("Database connection failed:", err.message);
    if (exitOnFailure) {
      process.exit(1);
    }
    throw err;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
