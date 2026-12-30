// 修改後執行 `npm run db:generate` 產生遷移檔(server/db/migrations)
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

const pk = () => integer('id').primaryKey({ autoIncrement: true });
const bool = (col: string) => integer(col, { mode: 'boolean' });

/** 員工 */
export const employees = sqliteTable('employees', {
  id: pk(),
  empNo: text('emp_no').notNull().unique(),
  name: text('name').notNull(),
  active: bool('active').notNull().default(true), // 管理員手動停用開關
  effectiveDate: text('effective_date').notNull(), // 生效日期 YYYY-MM-DD:當天起才能預點
  endDate: text('end_date'), // 失效日期 YYYY-MM-DD:含當天,之後不能預點;空白 = 沒有期限
  remark: text('remark').notNull().default(''),
  loginKey: text('login_key').unique(), // QR code 登入金鑰(隨機碼,可重新產生)
  pinRequired: bool('pin_required'), // 個別 PIN 設定:null = 跟隨公司,true = 需要,false = 免 PIN
  pinHash: text('pin_hash'), // scrypt 雜湊 "salt:hash";null = 尚未設定
});

export type Employee = typeof employees.$inferSelect;