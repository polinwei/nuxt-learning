// 今天有效的員工(生效日期 <= 今天 <= 失效日期)。
export default defineEventHandler((event) => {
  const q = getQuery(event);
  
  return listEmployees(q.q as string | undefined);
});