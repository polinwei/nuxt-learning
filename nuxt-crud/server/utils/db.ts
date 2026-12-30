// 資料庫連線(Drizzle + better-sqlite3)與啟動時的遷移
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as schema from '../db/schema';

function create() {
  mkdirSync(dirname(dbPath), { recursive: true });
  // 若 meal.db 不存在，better-sqlite3 會自動建立檔案
  const sqlite = new Database(dbPath);
  sqlite.pragma('journal_mode = WAL'); // 多人同時讀寫較順
  sqlite.pragma('foreign_keys = ON'); // 啟用外鍵,防止資料對不上
  return drizzle(sqlite, { schema });
}

let instance: ReturnType<typeof create> | undefined;

/** 取得資料庫(整個程式共用一個連線) */
export const useDb = () => (instance ??= create());
export type Db = ReturnType<typeof useDb>;
/** 交易內使用的資料庫物件型別 */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** 套用尚未執行的遷移(server/db/migrations,由 `npm run db:generate` 產生) */
export function runMigrations() {
  const folder = process.env.MEAL_MIGRATIONS || join(process.cwd(), 'server/db/migrations');
  if (!existsSync(join(folder, 'meta', '_journal.json'))) {
    throw new Error(`找不到資料庫遷移檔(${folder})。請先執行 npm run db:generate`);
  }
  migrate(useDb(), { migrationsFolder: folder });
}