import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // npm install generates the client before .env exists, and that step needs no database.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
