import { PrismaClient } from "@prisma/client";
import {
  hydrateDatabase,
  persistDatabase,
  refreshDatabaseIfNeeded,
  withDatabaseLock,
} from "@/server/database-store";

const WRITE_OPERATIONS = new Set([
  "create",
  "createMany",
  "createManyAndReturn",
  "update",
  "updateMany",
  "updateManyAndReturn",
  "upsert",
  "delete",
  "deleteMany",
]);

const databaseUrl = await hydrateDatabase();
process.env.DATABASE_URL = databaseUrl;

function createPrisma() {
  const base = new PrismaClient({
    datasourceUrl: databaseUrl,
  });

  const client = base.$extends({
    query: {
      $allModels: {
        async $allOperations({ operation, args, query }) {
          return withDatabaseLock(async () => {
            await refreshDatabaseIfNeeded(base, databaseUrl);
            const result = await query(args);
            if (WRITE_OPERATIONS.has(operation)) {
              await persistDatabase(databaseUrl);
            }
            return result;
          });
        },
      },
    },
  });

  return { base, client };
}

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createPrisma>["client"];
};

export const prisma = globalForPrisma.prisma ?? createPrisma().client;

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
