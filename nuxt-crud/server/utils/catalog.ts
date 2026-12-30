// 員工的資料操作(商務規則集中在這裡,API 檔只負責收發)
import { and, asc, count, eq, gte, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import { employees } from '../db/schema';
import type { Employee } from '../db/schema';
import { randomBytes } from 'crypto';

function checkDates(effectiveDate: string, endDate?: string | null) {
  if (endDate && endDate < effectiveDate) throw httpError(400, '失效日期不能早於生效日期');
}

// ==================== 員工 ====================
/**
 * 員工端:只列出「今天有效」的員工(生效日期 <= 今天 <= 失效日期,且未被停用)
 */
export function listEmployees(q?: string) {
  const today = todayStr();
  const keyword = q?.trim().slice(0, 50);
  // LIKE 的萬用字元 % _ 要跳脫,避免使用者輸入 % 就列出全部
  const pattern = keyword ? `%${keyword.replace(/[\\%_]/g, '\\$&')}%` : undefined;
  const rows = useDb()
    .select()
    .from(employees)
    .where(
      and(
        //eq(employees.active, true),
        lte(employees.effectiveDate, today),
        or(isNull(employees.endDate), gte(employees.endDate, today)),
        pattern
          ? or(sql`${employees.empNo} like ${pattern} escape '\\'`, sql`${employees.name} like ${pattern} escape '\\'`)
          : undefined,
      ),
    )
    .orderBy(asc(employees.empNo))
    .limit(keyword ? 50 : -1) // -1 = 不限制
    .all();
  // needPin = 這位員工登入時是否需要 PIN(個別設定優先,否則跟隨公司);前端據此決定要不要顯示 PIN 輸入
  return rows.map((e) => {
    const st = employmentStatus(e);
    return {
      ...safeEmployee(e),
      status: st,
      statusLabel: STATUS_LABEL[st],
      hasPin: !!e.pinHash,      
      needPin: e.pinRequired ?? false,
    };
  }
  );
}
// 新增員工
export function addEmployee(input: {
  empNo: string; name: string; effectiveDate: string;
  endDate?: string; remark?: string; pin: string;
}) {
  checkDates(input.effectiveDate, input.endDate);
  return sqliteGuard(() =>
    safeEmployee(
      useDb().insert(employees).values({
        empNo: input.empNo.trim(), name: input.name.trim(),
        effectiveDate: input.effectiveDate, endDate: input.endDate ?? null,
        remark: input.remark ?? '', pinHash: input.pin,
      }).returning()
        .get(),
    ))
}

// 更新員工
export function patchEmployee(
  id: number,
  patch: {
    name?: string; active?: boolean; pinRequired?: boolean | null;
    remark?: string; effectiveDate?: string; endDate?: string | null;
  },
) {
  const db = useDb();
  const cur = db.select().from(employees).where(eq(employees.id, id)).get();
  if (!cur) throw httpError(404, '員工不存在');
  checkDates(patch.effectiveDate ?? cur.effectiveDate, patch.endDate === undefined ? cur.endDate : patch.endDate);
  // 只更新有傳的欄位(undefined 會被略過;null 代表要清空)
  const set = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
  if (Object.keys(set).length === 0) return safeEmployee(cur);
  return sqliteGuard(() => safeEmployee(db.update(employees).set(set).where(eq(employees.id, id)).returning().get()!));
}

// 刪除員工
export function deleteEmployee(id: number) {
  const db = useDb();
  const emp = db.select().from(employees).where(eq(employees.id, id)).get();
  if (!emp) throw httpError(404, '找不到這位員工');
  //if (emp.active) throw httpError(400, '只能刪除已停用的員工');
  return sqliteGuard(() =>
    useDb().delete(employees).where(eq(employees.id, id)).returning().get(),
  );
}

/** 後台重設員工 PIN */
export function setEmployeePin(id: number, pin: string) {
  const r = useDb().update(employees).set({ pinHash: hashPin(pin) }).where(eq(employees.id, id)).run();
  if (r.changes === 0) throw httpError(404, '員工不存在');  
  return { ok: true };
}

/**
 * 取得員工的 QR 登入金鑰(沒有就產生;regenerate=true 則重新產生,舊 QR 立即失效)。
 * ids 省略 = 全部「今天有效」的員工。回傳給後台用來畫 QR code 與列印。
 */
export function qrKeys(ids?: number[], regenerate = false) {
  const db = useDb();
  const rows = db
    .select({ e: employees })
    .from(employees)    
    .where(ids?.length ? inArray(employees.id, ids) : eq(employees.active, true))
    .orderBy(asc(employees.empNo))
    .all();
  const today = todayStr();
  const out: { id: number; empNo: string; name: string; key: string }[] = [];
  for (const { e } of rows) {
    if (!ids?.length && employmentStatus(e, today) !== 'ACTIVE') continue;
    let key = e.loginKey;
    if (!key || regenerate) {
      key = randomBytes(18).toString('hex');
      db.update(employees).set({ loginKey: key }).where(eq(employees.id, e.id)).run();
    }
    out.push({ id: e.id, empNo: e.empNo, name: e.name, key });
  }
  return out;
}