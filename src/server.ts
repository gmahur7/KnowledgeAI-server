import type { Server } from "node:http";

import { createApp } from "./app.js";
import { createContainer } from "./container.js";
import { env } from "./config/env.js";
import { pgPool } from "./infra/database/postgres.js";
import { checkPrismaConnection, prisma } from "./infra/database/prisma.js";
import { checkRedisConnection, disconnectRedis } from "./infra/cache/redis.js";
import { logger } from "./infra/logging/logger.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function bootstrap(): Promise<void> {
  await verifyDependencies();

  const container = createContainer();
  const app = createApp(container);

  const server = app.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV },
      "🚀 Server listening"
    );
  });

  server.on("error", (error) => {
    logger.fatal({ err: error }, "HTTP server error");
    process.exit(1);
  });

  registerProcessHandlers(server);
}

async function verifyDependencies(): Promise<void> {
  const [dbOk, redisOk] = await Promise.all([
    checkPrismaConnection(),
    checkRedisConnection(),
  ]);

  if (!dbOk || !redisOk) {
    logger.fatal(
      { dbOk, redisOk },
      "Startup dependency check failed; aborting"
    );
    await closeResources();
    process.exit(1);
  }

  logger.info("Dependency checks passed (database, redis)");
}

function registerProcessHandlers(server: Server): void {
  let shuttingDown = false;

  const shutdown = async (signal: string, exitCode = 0): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;

    logger.info({ signal }, "Graceful shutdown initiated");

    const forceTimer = setTimeout(() => {
      logger.fatal("Shutdown timed out; forcing exit");
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceTimer.unref();

    try {
      // Stop accepting new connections and drain in-flight requests.
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });

      await closeResources();

      clearTimeout(forceTimer);
      logger.info("Graceful shutdown complete");
      process.exit(exitCode);
    } catch (error) {
      logger.fatal({ err: error }, "Error during shutdown");
      process.exit(1);
    }
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  process.on("uncaughtException", (error) => {
    logger.fatal({ err: error }, "Uncaught exception");
    void shutdown("uncaughtException", 1);
  });

  process.on("unhandledRejection", (reason) => {
    logger.fatal({ err: reason }, "Unhandled promise rejection");
    void shutdown("unhandledRejection", 1);
  });
}

async function closeResources(): Promise<void> {
  await Promise.allSettled([
    prisma.$disconnect(),
    disconnectRedis(),
    pgPool.end(),
  ]);
}

void bootstrap();
