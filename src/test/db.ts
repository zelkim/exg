import { db } from "@/lib/db";
import { testOutbox } from "@/lib/email";

/** Empties every app table. Call in `beforeEach` of integration tests. */
export async function resetDatabase() {
  if (!process.env.DATABASE_URL?.includes("exg_test")) {
    throw new Error("Refusing to truncate a database that is not the test database");
  }
  const tables = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length > 0) {
    const list = tables.map((t) => `"public"."${t.tablename}"`).join(", ");
    await db.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
  }
  testOutbox.length = 0;
}
