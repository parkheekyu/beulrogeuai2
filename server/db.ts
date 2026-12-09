import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

type Db = ReturnType<typeof drizzle<typeof schema>>;

// DATABASE_URL이 없으면(로컬 개발) 내장 Postgres(PGlite)를 파일로 띄워서 쓴다.
export const isLocalDb = !process.env.DATABASE_URL;

async function createLocalDb(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const client = new PGlite("./.local/pgdata");
  const localDb = drizzlePglite(client, { schema });
  await migrate(localDb, { migrationsFolder: "./.local/migrations" });
  console.log("[db] DATABASE_URL 없음 → 로컬 내장 DB(.local/pgdata) 사용");
  return localDb as unknown as Db;
}

export const pool = isLocalDb
  ? undefined
  : new Pool({ connectionString: process.env.DATABASE_URL });

export const db: Db = isLocalDb
  ? await createLocalDb()
  : drizzle({ client: pool!, schema });
