import { chmodSync, copyFileSync, existsSync, mkdirSync, statSync } from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function bundledDatabasePath() {
  const candidates = [
    path.join(process.cwd(), "prisma", "dev.db"),
    path.join("/var/task", "prisma", "dev.db"),
    path.join(process.cwd(), ".next", "server", "prisma", "dev.db"),
  ];

  return candidates.find((candidate) => existsSync(candidate));
}

function sqliteFileUrl(filePath: string) {
  return `file:${filePath.replace(/\\/g, "/")}`;
}

function resolveDatabaseUrl() {
  const configured = (process.env.DATABASE_URL || "")
    .trim()
    .replace(/^["']|["']$/g, "");

  if (process.env.VERCEL) {
    const source = bundledDatabasePath();
    const target = "/tmp/renta.db";

    if (source) {
      mkdirSync("/tmp", { recursive: true });
      const shouldCopy = !existsSync(target) || statSync(target).size === 0;
      if (shouldCopy) copyFileSync(source, target);
      try {
        chmodSync(target, 0o666);
      } catch {
        // The temporary database is already writable.
      }
      return sqliteFileUrl(target);
    }
  }

  if (configured.startsWith("file:")) return configured;
  return "file:./dev.db";
}

const databaseUrl = resolveDatabaseUrl();
process.env.DATABASE_URL = databaseUrl;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: databaseUrl,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
