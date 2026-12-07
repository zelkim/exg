import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";
import { env } from "./env";

/** The client handed to `db.$transaction(async (tx) => ...)` callbacks. */
export type Tx = Prisma.TransactionClient;

const globalForDb = globalThis as unknown as { __exgDb?: PrismaClient };

function createClient() {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: env.databaseUrl }) });
}

// One client per process; Next dev hot reloads would otherwise open new pools.
export const db: PrismaClient = globalForDb.__exgDb ?? createClient();
if (process.env.NODE_ENV !== "production") globalForDb.__exgDb = db;
