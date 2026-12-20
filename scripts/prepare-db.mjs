import { execSync } from "node:child_process";
import { existsSync, unlinkSync } from "node:fs";

const configured = process.env.DATABASE_URL || "file:./dev.db";
process.env.DATABASE_URL = configured;

if (process.env.VERCEL && configured.startsWith("file:")) {
  for (const file of ["prisma/dev.db", "prisma/dev.db-journal"]) {
    if (existsSync(file)) unlinkSync(file);
  }
}

execSync("npx prisma db push --skip-generate", {
  stdio: "inherit",
  env: process.env,
});

execSync("node prisma/seed.mjs", {
  stdio: "inherit",
  env: process.env,
});
