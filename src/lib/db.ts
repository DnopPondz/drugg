import mongoose from "mongoose";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached = global.mongooseCache ?? { conn: null, promise: null };
const CONNECTION_RETRY_DELAY_MS = 15_000;
let lastConnectionErrorAt = 0;

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

export async function connectToDatabase() {
  if (cached.conn) {
    return cached.conn;
  }

  if (
    lastConnectionErrorAt &&
    Date.now() - lastConnectionErrorAt < CONNECTION_RETRY_DELAY_MS
  ) {
    throw new Error("MongoDB connection recently failed; using local storage fallback.");
  }

  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("Please define MONGODB_URI in .env.local");
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 2500,
    });
  }

  try {
    cached.conn = await cached.promise;
    lastConnectionErrorAt = 0;
  } catch (error) {
    cached.promise = null;
    lastConnectionErrorAt = Date.now();
    throw error;
  }

  return cached.conn;
}

export function isDatabaseUnavailable(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  return /ECONNREFUSED|ENOTFOUND|ETIMEOUT|querySrv|server selection|MONGODB_URI|local storage fallback/i.test(
    error.message,
  );
}
