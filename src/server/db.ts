import { copyFileSync, existsSync, mkdirSync } from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function bundledDatabasePath() {
  const candidates = [
    path.join(process.cwd(), "prisma", "dev.db"),
    path.join("/var/task", "prisma", "dev.db"),
  ];

  return candidates.find((candidate) => existsSync(candidate));
}

function sqliteDatabaseUrl(url?: string) {
  const value = (url || "").trim().replace(/^["']|["']$/g, "");
  return value.startsWith("file:") ? value : "file:./dev.db";
}

function databaseUrl() {
  if (process.env["VERCEL"]) {
    const source = bundledDatabasePath();
    const target = "/tmp/renta.db";

    if (source) {
      mkdirSync("/tmp", { recursive: true });
      if (!existsSync(target)) {
        copyFileSync(source, target);
      }
      return `file:${target}`;
    }
  }

  return sqliteDatabaseUrl(process.env["DATABASE_URL"]);
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: databaseUrl(),
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
