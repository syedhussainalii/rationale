import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase(): Promise<void> {
  if (!env.MONGODB_URI) {
    console.warn(
      "MONGODB_URI is not configured; API is running without a database connection.",
    );
    return;
  }

  await mongoose.connect(env.MONGODB_URI);
  console.info("Connected to MongoDB.");
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
