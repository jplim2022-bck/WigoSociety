import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer = null;

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/wigo_society';
  const allowMemoryFallback = process.env.USE_MEMORY_DB_FALLBACK !== 'false';

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: allowMemoryFallback ? 2500 : 10000,
    });
    console.log(`[DB] Connected to MongoDB at ${uri}`);
    return { mode: 'external', uri };
  } catch (err) {
    if (!allowMemoryFallback) {
      throw err;
    }

    console.warn(`[DB] External MongoDB unavailable (${err.message}). Starting embedded MongoDB instance...`);
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'wigo_society' },
    });
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log(`[DB] Connected to embedded MongoDB at ${memUri}`);
    return { mode: 'memory', uri: memUri };
  }
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

