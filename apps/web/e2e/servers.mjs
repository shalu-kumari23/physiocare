import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webRoot = path.resolve(__dirname, "..");
const apiRoot = path.resolve(webRoot, "..", "api");

// Resolve backend dependencies directly from apps/api/node_modules.
const requireFromApi = createRequire(path.join(apiRoot, "package.json"));
const { MongoMemoryReplSet } = requireFromApi("mongodb-memory-server");
const bcrypt = requireFromApi("bcrypt");

function resolveMongoBinaryOptions() {
  const version = process.env.MONGOMS_VERSION || "8.2.6";
  if (process.env.MONGOMS_SYSTEM_BINARY) {
    return { version, systemBinary: process.env.MONGOMS_SYSTEM_BINARY };
  }
  return { version };
}

let replSet;
let apiServer;
let viteProcess;

async function start() {
  replSet = await MongoMemoryReplSet.create({
    binary: resolveMongoBinaryOptions(),
    replSet: { count: 1, storageEngine: "wiredTiger" }
  });

  const mongoUri = replSet.getUri();
  process.env.NODE_ENV = "test";
  process.env.PORT = "5055";
  process.env.MONGODB_URI = mongoUri;
  process.env.JWT_SECRET = "physiocare_e2e_test_jwt_secret_key_123456";
  process.env.JWT_EXPIRES_IN = "2h";
  process.env.CLIENT_URL = "http://localhost:5174";

  const { connectDB, disconnectDB } = await import(
    new URL("../../api/src/config/db.js", import.meta.url).href
  );
  const { default: app } = await import(
    new URL("../../api/src/app.js", import.meta.url).href
  );
  const { default: User } = await import(
    new URL("../../api/src/models/User.js", import.meta.url).href
  );

  await connectDB(mongoUri, { exitOnFailure: false });

  // Provision synthetic test admin account (never hardcoded in production).
  const adminPassword = process.env.E2E_ADMIN_PASSWORD || "AdminE2EPass123";
  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await User.create({
    fullName: "E2E Platform Admin",
    email: "admin.e2e@example.com",
    phone: "+1 555 900 9000",
    passwordHash,
    role: "admin"
  });

  await new Promise((resolve) => {
    apiServer = app.listen(5055, () => {
      console.log("[E2E] Express API listening on http://localhost:5055");
      resolve();
    });
  });

  const viteBin = path.join(webRoot, "node_modules", "vite", "bin", "vite.js");
  viteProcess = spawn(
    process.execPath,
    [viteBin, "--port", "5174", "--strictPort"],
    {
      cwd: webRoot,
      env: {
        ...process.env,
        VITE_API_BASE_URL: "http://localhost:5055/api/v1"
      },
      stdio: "inherit"
    }
  );

  const shutdown = async () => {
    if (viteProcess && !viteProcess.killed) {
      viteProcess.kill("SIGTERM");
    }
    if (apiServer) {
      await new Promise((res) => apiServer.close(res));
    }
    await disconnectDB();
    if (replSet) {
      await replSet.stop();
    }
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch((err) => {
  console.error("[E2E] Failed to start test servers:", err);
  process.exit(1);
});
