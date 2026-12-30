// 所有 API 的輸入驗證規則(zod)集中在這裡:要調整欄位限制只需改這個檔案。
import { z } from 'zod';

const int = z.number().int();
const text1 = z.string().trim().min(1, '必填欄位不可空白');
const pin = z.string().regex(/^\d{4,8}$/, 'PIN 必須是 4~8 位數字');
const ymd = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式必須是 YYYY-MM-DD')
  .refine((s) => !isNaN(Date.parse(s)), '不存在的日期');



const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, '定時時間格式必須是 HH:mm(例 02:30)');
const sync = z.object({
  enabled: z.boolean(),
  host: z.string().trim().max(200),
  port: int.min(1).max(65535),
  database: z.string().trim().max(128),
  user: z.string().trim().max(128),
  password: z.string().max(200).optional(), // 空白 = 保持原本的密碼
  encrypt: z.boolean(),
  trustServerCertificate: z.boolean(),
  connectTimeoutSec: int.min(1).max(120),
  deptSql: z.string().max(50000), deptSqlFile: z.string().max(500),
  empSql: z.string().max(50000), empSqlFile: z.string().max(500),
  scheduleTimes: z.array(hhmm).max(24),
});

export const S = {
  adminLogin: z.object({
    password: z.string().min(1, '請輸入密碼'),
    operator: z.string().trim().min(1, '請填寫操作人姓名').max(20, '操作人姓名最多 20 字'),
  }),
  employee: z.object({
    empNo: text1, name: text1,
    effectiveDate: ymd, endDate: ymd.optional(), remark: z.string().optional(), pin,
  }),
  employeePatch: z.object({
    name: text1.optional(), active: z.boolean().optional(),
    pinRequired: z.boolean().nullable().optional(), // null = 跟隨設定
    remark: z.string().optional(), effectiveDate: ymd.optional(),
    endDate: ymd.nullable().optional(), // null = 清除失效日期
  }),
  pinBody: z.object({ pin }),
  qrKeys: z.object({ ids: z.array(int).optional(), regenerate: z.boolean().optional() }),
};
