// 日期工具:所有「日期」都用公司時區的 YYYY-MM-DD 字串,避免時區造成差一天
export const MEAL_TYPES = ['BREAKFAST', 'LUNCH', 'DINNER'] as const;
export type MealType = (typeof MEAL_TYPES)[number];
export const MEAL_LABEL: Record<string, string> = { BREAKFAST: '早餐', LUNCH: '中餐', DINNER: '晚餐' };

const dayFmt = new Intl.DateTimeFormat('sv-SE', {
  timeZone: appConfig.timezone, year: 'numeric', month: '2-digit', day: '2-digit',
});

/** 公司時區的今天 */
export const todayStr = (): string => dayFmt.format(new Date());

/** 日期字串加減天數 */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const isDateStr = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));

export const mealIndex = (m: string): number => MEAL_TYPES.indexOf(m as MealType);

/** 字串轉整數(不合法回傳 undefined) */
export function toInt(v: unknown): number | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isInteger(n) ? n : undefined;
}

// ---------- 時區換算 ----------
function tzOffsetMs(at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: appConfig.timezone, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(at);
  const g = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second')) - at.getTime();
}

/** 公司時區的「某日 hh:mm」→ 真正的時間點(Date)。例:2026-11-05 17:00 台灣時間 */
export function zonedToUtc(date: string, hh = 0, mm = 0): Date {
  const [y, m, d] = date.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  return new Date(guess - tzOffsetMs(new Date(guess)));
}

// ---------- 員工在職狀態 ----------
export type EmploymentStatus = 'ACTIVE' | 'DISABLED' | 'NOT_STARTED' | 'ENDED';
export const STATUS_LABEL: Record<EmploymentStatus, string> = {
  ACTIVE: '在職', DISABLED: '已停用', NOT_STARTED: '尚未生效', ENDED: '已失效',
};

/** 生效日期 <= 日期 <= 失效日期(失效日期空白 = 沒有上限)才算有效;日期是 YYYY-MM-DD,可直接字串比較 */
export function employmentStatus(
  e: { active: boolean; effectiveDate: string; endDate: string | null },
  on: string = todayStr(),
): EmploymentStatus {
  if (!e.active) return 'DISABLED';
  if (e.effectiveDate > on) return 'NOT_STARTED';
  if (e.endDate && on > e.endDate) return 'ENDED';
  return 'ACTIVE';
}

const hmFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: appConfig.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
/** 主機運行時區的現在時間 HH:mm(排程比對用) */
export const nowHm = (): string => hmFmt.format(new Date());
