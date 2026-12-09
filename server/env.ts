// 다른 모듈보다 먼저 import 되어 .env 값을 process.env에 올린다.
// (Replit처럼 환경변수가 이미 주입된 곳에서는 .env가 없어도 그냥 넘어간다.)
try {
  (process as any).loadEnvFile?.(".env");
} catch {
  // .env 없음 → 주입된 환경변수만 사용
}
