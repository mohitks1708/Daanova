import app from "./app.js";
import prisma from "./lib/prisma.js";
import environment from "./config/environment.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;
let isShuttingDown = false;

const server = app.listen(environment.PORT, () => {
  console.log(`Daanova server is running on http://localhost:${environment.PORT}`);
});

async function disconnectPrisma() {
  try {
    await prisma.$disconnect();
  } catch (error) {
    console.error("Failed to disconnect from the database:", error.message);
  }
}

async function shutdown(signal) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  console.log(`${signal} received. Shutting down Daanova safely...`);

  const forcedShutdown = setTimeout(() => {
    console.error("Graceful shutdown timed out. Forcing the server to stop.");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  forcedShutdown.unref();

  server.close(async (error) => {
    if (error) {
      console.error("Failed to close the HTTP server:", error.message);
    }

    await disconnectPrisma();
    clearTimeout(forcedShutdown);
    process.exit(error ? 1 : 0);
  });
}

server.on("error", async (error) => {
  console.error("Daanova server failed to start:", error.message);
  await disconnectPrisma();
  process.exit(1);
});

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
