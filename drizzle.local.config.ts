import { defineConfig } from "drizzle-kit";

// 로컬 개발용: DATABASE_URL 없이 내장 Postgres(PGlite)에 쓸 스키마 SQL을 생성한다.
export default defineConfig({
  out: "./.local/migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
});
