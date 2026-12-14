import mongoose from "mongoose";
import { env } from "./env";
type Cache = { conn: Promise<typeof mongoose> | null };
const g = globalThis as unknown as { __sf_mongoose?: Cache };
if (!g.__sf_mongoose) g.__sf_mongoose = { conn: null };
export async function connectDB(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (!g.__sf_mongoose!.conn) {
    g.__sf_mongoose!.conn = mongoose.connect(env().MONGODB_URI, { maxPoolSize: 20, bufferCommands: false });
  }
  try { return await g.__sf_mongoose!.conn; }
  catch (e) { g.__sf_mongoose!.conn = null; throw e; }
}
