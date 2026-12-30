// 伺服器啟動時:套用資料庫遷移,資料庫是空的就放入示範資料
import { seedIfEmpty } from '../db/seed';

export default defineNitroPlugin(() => {
  runMigrations(); 
  seedIfEmpty();
  console.log(`[db] 資料庫就緒:${dbPath}`);
});