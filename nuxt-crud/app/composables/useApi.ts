// 共用 API 呼叫函式
export const useApi = () => {
  const stored = (k: string) => (import.meta.client ? sessionStorage.getItem(k) ?? '' : '');
  
  async function call<T = any>(url: string, opts: Record<string, any> = {}): Promise<T> {
    const token = stored('token');
    try {
      return await $fetch<T>(url, {
        ...opts,
        headers: { ...(opts.headers ?? {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
    } catch (e: any) {
      const m = e?.data?.message;
      // 錯誤代碼(員工端錯誤才有)讓畫面可依語言翻譯:見 useLang().errText
      const err: any = new Error(Array.isArray(m) ? m.join('、') : m || e?.message || '發生錯誤');
      err.code = e?.data?.data?.code;
      err.params = e?.data?.data?.params;
      throw err;
    }
  }
  return { call };
}
/** 本機日期 → YYYY-MM-DD */
export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const fmtDay = (s: string) =>
  new Date(`${s}T00:00:00`).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric', weekday: 'short' });

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
