import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is missing. Copy .env.example to .env");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

// The dev server reloads this file on every save. Keeping the client on globalThis
// stops each reload from opening new connections.
const store = globalThis as unknown as { db?: ReturnType<typeof createClient> };
export const db = (store.db ??= createClient());
