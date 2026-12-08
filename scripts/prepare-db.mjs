import { execSync } from "node:child_process";

process.env.DATABASE_URL = "file:./dev.db";

execSync("npx prisma db push --skip-generate", {
  stdio: "inherit",
  env: process.env,
});

execSync("node prisma/seed.mjs", {
  stdio: "inherit",
  env: process.env,
});
