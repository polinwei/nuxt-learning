// drizzle-kit 設定:schema 改完後執行 `npm run db:generate` 產生遷移檔(dev / build 會自動執行)
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
  dbCredentials: { url: './data/meal.db' }, // 只有 db:studio 會用到
});