import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { connectDB, disconnectDB } from "../../src/config/db.js";

let mongoServer;

function resolveMongoBinaryOptions() {
  const version = process.env.MONGOMS_VERSION || "8.2.6";
  if (process.env.MONGOMS_SYSTEM_BINARY) {
    return { version, systemBinary: process.env.MONGOMS_SYSTEM_BINARY };
  }

  const cachedWinBinary = path.join(
    os.homedir(),
    ".cache",
    "mongodb-binaries",
    `mongod-x64-win32-${version}.exe`
  );
  if (process.platform === "win32" && fs.existsSync(cachedWinBinary)) {
    return { version, systemBinary: cachedWinBinary };
  }

  return { version };
}

export async function setupTestDB() {
  mongoServer = await MongoMemoryReplSet.create({
    binary: resolveMongoBinaryOptions(),
    replSet: { count: 1, storageEngine: "wiredTiger" }
  });
  const uri = mongoServer.getUri();
  await connectDB(uri, { exitOnFailure: false });
}

export async function clearTestDB() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function teardownTestDB() {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
}
