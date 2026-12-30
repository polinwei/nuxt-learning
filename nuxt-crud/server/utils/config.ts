// 設定檔 config.json:放在「資料夾根目錄」(開發時)或「exe 旁邊」(打包後),第一次執行會自動產生。
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface AppConfig {
  port: number; // 打包後的 exe 使用(開發時用 nuxt dev 的連接埠)
  adminPassword: string; // 後台密碼,請務必修改
  dbFile: string; // SQLite 檔案路徑(相對於 baseDir)
  timezone: string; // 公司時區,用來判斷「今天」  
  publicUrl: string; // 產生 QR code 用的網址(例 https://192.168.1.20:3000);空白 = 自動偵測
  showErrStack?: boolean; // 是否在前端顯示錯誤堆疊訊息,預設 false
  https: {
    enabled: boolean; // 啟用 HTTPS(exe 啟動器與開發模式都會讀取)
    certFile: string; // 憑證檔(PEM),相對於 baseDir;不存在時 exe 會自動產生自簽憑證
    keyFile: string; // 私鑰檔(PEM)
  };
}

const defaults: AppConfig = {
  port: 3000,
  adminPassword: 'admin123',
  dbFile: 'data/meal.db',
  timezone: 'Asia/Taipei',
  showErrStack: false,
  publicUrl: '',
  https: { enabled: false, certFile: 'ssl/server.crt', keyFile: 'ssl/server.key' },
};

/** 可寫入的實體目錄:exe 所在資料夾(由啟動器以 MEAL_HOME 傳入);開發時為專案根目錄 */
export const baseDir = process.env.MEAL_HOME || process.cwd();

function load(): AppConfig {
  const file = join(baseDir, 'config.json');
  if (!existsSync(file)) {
    writeFileSync(file, JSON.stringify(defaults, null, 2), 'utf8');
    return { ...defaults };
  }
  const user = JSON.parse(readFileSync(file, 'utf8'));
  // https 是巢狀物件,要逐欄位合併(舊的 config.json 沒有這一段也能運作)
  return { ...defaults, ...user, https: { ...defaults.https, ...(user.https ?? {}) } };
}

export const appConfig: AppConfig = load();
export const dbPath = resolve(baseDir, appConfig.dbFile);
