// 取得(必要時產生)QR 登入金鑰;regenerate=true 會讓舊 QR 失效
export default defineEventHandler(async (event) => {
  const b = await parseBody(event, S.qrKeys);
  return qrKeys(b.ids, b.regenerate ?? false);
});
