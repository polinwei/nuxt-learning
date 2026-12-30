// HTTP 共用工具:錯誤、請求內容驗證、資料庫錯誤轉換
import type { H3Event } from 'h3';
import type { z } from 'zod';

/**
 * 丟出會回給前端的錯誤。message 是預設(中文)訊息;
 * 員工端的錯誤另外帶 code / params,前端會依目前語言(中/英)翻譯,找不到才顯示 message。
 */
export const httpError = (statusCode: number, message: string, code?: string, params?: Record<string, unknown>) =>
  createError({ statusCode, message, data: code ? { code, params } : undefined });

/** 讀取並驗證 JSON body;不合法 → 400,訊息盡量是中文 */
export async function parseBody<T extends z.ZodTypeAny>(event: H3Event, schema: T): Promise<z.infer<T>> {
  const r = schema.safeParse((await readBody(event)) ?? {});
  if (!r.success) {
    const msg = r.error.issues
      .map((i) => (/[\u4e00-\u9fff]/.test(i.message) ? i.message : `${i.path.join('.')} ${i.message}`))
      .join('、');
    throw httpError(400, msg);
  }
  return r.data;
}

/** 路徑參數(如 /employees/[id])轉整數 */
export function idParam(event: H3Event, name = 'id'): number {
  const n = Number(getRouterParam(event, name));
  if (!Number.isInteger(n)) throw httpError(400, `參數 ${name} 不合法`);
  return n;
}

/** 把 SQLite 唯一鍵 / 外鍵錯誤轉成友善訊息 */
export function sqliteGuard<T>(fn: () => T): T {
  try {
    return fn();
  } catch (e: any) {
    if (e?.code === 'SQLITE_CONSTRAINT_UNIQUE') throw httpError(409, '名稱或編號已存在');
    if (e?.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') throw httpError(409, '這筆資料仍被其他資料使用,無法刪除或修改');
    throw e;
  }
}

/** 取得查詢字串中的日期區間 from/to,沒傳就用「今天起 days 天」 */
export function dateRange(q: Record<string, any>, days = 7): [string, string] {
  const f = isDateStr(q.from) ? q.from : todayStr();
  const t = isDateStr(q.to) ? q.to : addDays(f, days - 1);
  if (t < f) throw httpError(400, '結束日期不能早於開始日期');
  return [f, t];
}
