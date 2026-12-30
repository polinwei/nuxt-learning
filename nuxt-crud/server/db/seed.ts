// 第一次啟動(資料庫是空的)時,塞入示範資料,方便立即試用。正式使用請到後台刪改。
import { employees } from './schema';

const dayFmt = new Intl.DateTimeFormat('sv-SE', {
  timeZone: appConfig.timezone, year: 'numeric', month: '2-digit', day: '2-digit',
});
/** 時區的今天 */
export const todayStr = (): string => dayFmt.format(new Date());

export function seedIfEmpty() {
  const db = useDb();  
    // 先檢查資料表是否已經有資料（隨便抓 1 筆即可，效能最好）
    const existing = db.select({ id: employees.id }).from(employees).limit(1).get();
    if (existing) {
      return; // 資料庫不是空的，直接結束，不塞入示範資料
    }
  db.transaction((tx) => {
    const staff: [string][] = [
      ['王小明'], ['李美玲'], ['陳志豪'],
      ['張大偉'], ['林雅婷'], ['黃建宏'], ['周怡君'],
      ['吳佩珊'], ['鄭宇軒'],
    ];    
    staff.forEach(([name], i) => {
      tx.insert(employees).values({
        empNo: `E${1001 + i}`, name, effectiveDate: todayStr(), pinHash: `E${1001 + i}`,
      }).run();
    });
    console.log(`[db] 已放入示範資料:${staff.length}筆員工`);
  });
}