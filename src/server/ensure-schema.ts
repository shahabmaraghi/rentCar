import { existsSync } from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const CUSTOM_PAGE_SQL = [
  `CREATE TABLE IF NOT EXISTS "CustomPage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "contentFormat" TEXT NOT NULL DEFAULT 'html',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "showInFooter" BOOLEAN NOT NULL DEFAULT false,
    "metaTitle" TEXT NOT NULL DEFAULT '',
    "metaDescription" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "CustomPage_path_key" ON "CustomPage"("path")`,
];

const BOOKING_PICKUP_SQL = [
  `ALTER TABLE "Booking" ADD COLUMN "pickupNonce" TEXT`,
  `ALTER TABLE "Booking" ADD COLUMN "pickupUsedAt" DATETIME`,
];

type SchemaObject = {
  type: string;
  name: string;
  tbl_name: string;
  sql: string | null;
};

type TableColumn = {
  name: string;
  type: string;
  notnull: number | bigint;
  dflt_value: string | null;
  pk: number | bigint;
};

function sqliteFileUrl(filePath: string) {
  const absolute = path.isAbsolute(filePath) ? filePath : path.resolve(filePath);
  return `file:${absolute.replace(/\\/g, "/")}`;
}

function fileFromDatabaseUrl(databaseUrl: string) {
  const filePath = databaseUrl.slice("file:".length);
  if (path.isAbsolute(filePath)) return filePath;

  const fromCwd = path.resolve(filePath);
  if (existsSync(fromCwd)) return fromCwd;

  return path.resolve("prisma", filePath);
}

export function bundledDatabasePath() {
  const candidates = [
    path.join(process.cwd(), "prisma", "dev.db"),
    path.join("/var/task", "prisma", "dev.db"),
    path.join(process.cwd(), ".next", "server", "prisma", "dev.db"),
  ];

  return candidates.find((candidate) => existsSync(candidate));
}

function quoteIdent(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

async function listSchema(client: PrismaClient) {
  return client.$queryRawUnsafe<SchemaObject[]>(
    `SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'`
  );
}

async function listColumns(client: PrismaClient, table: string) {
  return client.$queryRawUnsafe<TableColumn[]>(
    `PRAGMA table_info(${quoteIdent(table)})`
  );
}

async function applyFallbackSchema(client: PrismaClient) {
  for (const statement of CUSTOM_PAGE_SQL) {
    await client.$executeRawUnsafe(statement);
  }
  await addPickupColumns(client);
}

async function addPickupColumns(client: PrismaClient) {
  const columns = await listColumns(client, "Booking");
  const existing = new Set(columns.map((column) => column.name));

  for (const statement of BOOKING_PICKUP_SQL) {
    const name = statement.includes("pickupNonce") ? "pickupNonce" : "pickupUsedAt";
    if (existing.has(name)) continue;
    await client.$executeRawUnsafe(statement);
  }
}

async function addMissingColumns(
  source: PrismaClient,
  target: PrismaClient,
  table: string
) {
  const [sourceColumns, targetColumns] = await Promise.all([
    listColumns(source, table),
    listColumns(target, table),
  ]);
  const existing = new Set(targetColumns.map((column) => column.name));
  let changed = false;

  for (const column of sourceColumns) {
    if (existing.has(column.name) || Number(column.pk) > 0) continue;

    const parts = [
      `ALTER TABLE ${quoteIdent(table)} ADD COLUMN ${quoteIdent(column.name)}`,
      column.type || "TEXT",
    ];

    if (column.dflt_value != null) {
      parts.push(`DEFAULT ${column.dflt_value}`);
    } else if (Number(column.notnull) === 0) {
      parts.push("DEFAULT NULL");
    } else {
      continue;
    }

    await target.$executeRawUnsafe(parts.join(" "));
    changed = true;
  }

  return changed;
}

export async function ensureRuntimeSchema(databaseUrl: string) {
  if (!databaseUrl.startsWith("file:")) return false;

  const targetUrl = sqliteFileUrl(fileFromDatabaseUrl(databaseUrl));
  const target = new PrismaClient({ datasourceUrl: targetUrl });
  const sourcePath = bundledDatabasePath();
  const source =
    sourcePath && sqliteFileUrl(sourcePath) !== targetUrl
      ? new PrismaClient({ datasourceUrl: sqliteFileUrl(sourcePath) })
      : null;

  try {
    if (!source) {
      const tables = await listSchema(target);
      const hasCustomPage = tables.some(
        (item) => item.type === "table" && item.name === "CustomPage"
      );
      const before = await listColumns(target, "Booking");
      await addPickupColumns(target);
      const after = await listColumns(target, "Booking");
      const pickupChanged = after.length !== before.length;
      if (hasCustomPage) return pickupChanged;
      await applyFallbackSchema(target);
      return true;
    }

    const [sourceSchema, targetSchema] = await Promise.all([
      listSchema(source),
      listSchema(target),
    ]);
    const targetNames = new Set(targetSchema.map((item) => item.name));
    let changed = false;

    for (const item of sourceSchema.filter((entry) => entry.type === "table")) {
      if (targetNames.has(item.name) || !item.sql) continue;
      await target.$executeRawUnsafe(item.sql);
      changed = true;
    }

    const refreshedTarget = changed ? await listSchema(target) : targetSchema;
    const refreshedNames = new Set(refreshedTarget.map((item) => item.name));

    for (const item of sourceSchema.filter((entry) => entry.type === "index")) {
      if (refreshedNames.has(item.name) || !item.sql) continue;
      await target.$executeRawUnsafe(item.sql);
      changed = true;
    }

    const targetTables = new Set(
      (changed ? await listSchema(target) : refreshedTarget)
        .filter((item) => item.type === "table")
        .map((item) => item.name)
    );

    for (const table of sourceSchema
      .filter((item) => item.type === "table")
      .map((item) => item.name)) {
      if (!targetTables.has(table)) continue;
      if (await addMissingColumns(source, target, table)) changed = true;
    }

    const finalSchema = await listSchema(target);
    if (!finalSchema.some((item) => item.name === "CustomPage")) {
      await applyFallbackSchema(target);
      changed = true;
    }

    return changed;
  } finally {
    await target.$disconnect();
    if (source) await source.$disconnect();
  }
}
