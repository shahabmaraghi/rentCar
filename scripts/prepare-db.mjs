import { execSync } from "node:child_process";
import { existsSync, unlinkSync } from "node:fs";

function sqliteDatabaseUrl(url) {
  const value = (url || "").trim().replace(/^["']|["']$/g, "");
  return value.startsWith("file:") ? value : "file:./dev.db";
}

process.env.DATABASE_URL = sqliteDatabaseUrl(process.env.DATABASE_URL);

if (process.env.VERCEL) {
  for (const file of ["prisma/dev.db", "prisma/dev.db-journal"]) {
    if (existsSync(file)) unlinkSync(file);
  }
}

execSync("npx prisma generate", {
  stdio: "inherit",
  env: process.env,
});

execSync("npx prisma db push --skip-generate", {
  stdio: "inherit",
  env: process.env,
});

execSync("node prisma/seed.mjs", {
  stdio: "inherit",
  env: process.env,
});
