// 多個服務共用的小工具(獨立成檔,避免 catalog ↔ orders 互相引用)
import type { Employee } from '../db/schema';

/** 回傳給前端的員工資料:絕不含 PIN 雜湊與 QR 金鑰 */
export function safeEmployee({ pinHash, loginKey, ...rest }: Employee) {
  return rest;
}