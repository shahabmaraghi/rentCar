import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "fs";
import path from "path";
import { v2 as cloudinary } from "cloudinary";
import type { PrismaClient } from "@prisma/client";
import { cloudinaryCredentials } from "@/server/production-env";
import {
  bundledDatabasePath,
  ensureRuntimeSchema,
} from "@/server/ensure-schema";

const TARGET = "/tmp/renta.db";
const SNAPSHOT = "/tmp/renta-snapshot.db";
const REMOTE_PUBLIC_ID = "renta/database/renta.db";

type RemoteSnapshot = {
  version: number;
  bytes: Buffer;
};

let lastRemoteVersion = 0;
let lockChain = Promise.resolve();
let hydratedFromRemote = false;

function sqliteFileUrl(filePath: string) {
  return `file:${filePath.replace(/\\/g, "/")}`;
}

function localDatabaseUrl() {
  const configured = (process.env.DATABASE_URL || "")
    .trim()
    .replace(/^["']|["']$/g, "");

  if (configured.startsWith("file:")) return configured;
  return "file:./dev.db";
}

function fileFromUrl(databaseUrl: string) {
  if (!databaseUrl.startsWith("file:")) return null;
  return databaseUrl.slice("file:".length);
}

function configureCloudinary() {
  const credentials = cloudinaryCredentials();
  if (!credentials) return null;

  cloudinary.config({
    cloud_name: credentials.cloudName,
    api_key: credentials.apiKey,
    api_secret: credentials.apiSecret,
    secure: true,
  });

  return cloudinary;
}

function isSqlite(bytes: Buffer) {
  return bytes.length > 100 && bytes.subarray(0, 15).toString() === "SQLite format 3";
}

function writeDatabaseFile(target: string, bytes: Buffer) {
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, bytes);
  for (const extra of [`${target}-journal`, `${target}-wal`, `${target}-shm`]) {
    if (existsSync(extra)) unlinkSync(extra);
  }
  try {
    chmodSync(target, 0o666);
  } catch {
    // The temporary database is already writable.
  }
}

async function getRemoteResource() {
  const client = configureCloudinary();
  if (!client) return null;

  try {
    return await client.api.resource(REMOTE_PUBLIC_ID, {
      resource_type: "raw",
      type: "authenticated",
    });
  } catch {
    return null;
  }
}

async function downloadRemoteSnapshot(
  knownVersion?: number
): Promise<RemoteSnapshot | null> {
  const client = configureCloudinary();
  if (!client) return null;

  try {
    const resource = await getRemoteResource();
    if (!resource) return null;

    const version = Number(resource.version) || 0;
    if (knownVersion && version === knownVersion) {
      return { version, bytes: Buffer.alloc(0) };
    }

    const signed = client.utils.private_download_url(
      resource.public_id,
      resource.format || "db",
      {
        resource_type: "raw",
        type: "authenticated",
        expires_at: Math.floor(Date.now() / 1000) + 120,
      }
    );

    const response = await fetch(signed, { cache: "no-store" });
    if (!response.ok) return null;

    const bytes = Buffer.from(await response.arrayBuffer());
    if (!isSqlite(bytes)) return null;

    return { version, bytes };
  } catch {
    return null;
  }
}

export function withDatabaseLock<T>(fn: () => Promise<T>) {
  const run = lockChain.then(fn, fn);
  lockChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function syncAndPersistSchema(databaseUrl: string) {
  const changed = await ensureRuntimeSchema(databaseUrl);
  if (!changed) return;

  try {
    await persistDatabase(databaseUrl);
  } catch (error) {
    console.error("Could not persist the updated production database schema.", error);
  }
}

export async function hydrateDatabase() {
  if (!process.env.VERCEL) return localDatabaseUrl();

  mkdirSync("/tmp", { recursive: true });

  let remote = await downloadRemoteSnapshot();
  for (let attempt = 0; !remote && attempt < 3; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    remote = await downloadRemoteSnapshot();
  }

  if (remote) {
    writeDatabaseFile(TARGET, remote.bytes);
    lastRemoteVersion = remote.version;
    hydratedFromRemote = true;
    const databaseUrl = sqliteFileUrl(TARGET);
    await syncAndPersistSchema(databaseUrl);
    return databaseUrl;
  }

  const source = bundledDatabasePath();
  const shouldCopy =
    Boolean(source) && (!existsSync(TARGET) || statSync(TARGET).size === 0);

  if (source && shouldCopy) {
    copyFileSync(source, TARGET);
  }

  try {
    chmodSync(TARGET, 0o666);
  } catch {
    // The temporary database is already writable.
  }

  const databaseUrl = sqliteFileUrl(TARGET);
  await syncAndPersistSchema(databaseUrl);
  return databaseUrl;
}

export async function refreshDatabaseIfNeeded(
  client: PrismaClient,
  databaseUrl: string
) {
  if (!process.env.VERCEL) return;

  const filePath = fileFromUrl(databaseUrl);
  if (!filePath) return;

  const remote = await downloadRemoteSnapshot(lastRemoteVersion);
  if (!remote || remote.version === lastRemoteVersion) return;

  await client.$disconnect();
  writeDatabaseFile(filePath, remote.bytes);
  await client.$connect();
  lastRemoteVersion = remote.version;
  hydratedFromRemote = true;
  await syncAndPersistSchema(databaseUrl);
}

export async function persistDatabase(databaseUrl: string) {
  if (!process.env.VERCEL) return;

  const filePath = fileFromUrl(databaseUrl);
  const client = configureCloudinary();
  if (!filePath || !client || !existsSync(filePath)) {
    throw new Error("Production database could not be saved.");
  }

  if (!hydratedFromRemote) {
    throw new Error(
      "Refusing to overwrite the production database from a fallback copy."
    );
  }

  copyFileSync(filePath, SNAPSHOT);

  const uploaded = await client.uploader.upload(SNAPSHOT, {
    resource_type: "raw",
    type: "authenticated",
    public_id: "renta/database/renta",
    overwrite: true,
    invalidate: true,
    format: "db",
  });

  lastRemoteVersion = Number(uploaded.version) || lastRemoteVersion;
}
