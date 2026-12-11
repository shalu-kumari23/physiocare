import app from "./app.js";
import { connectDB, disconnectDB } from "./config/db.js";
import env from "./config/env.js";

async function startServer() {
  await connectDB();

  const server = app.listen(env.PORT, () => {
    console.log(`PhysioCare API running in ${env.NODE_ENV} mode on port ${env.PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down PhysioCare API gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer();
