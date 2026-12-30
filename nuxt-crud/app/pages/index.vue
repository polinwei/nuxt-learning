<script lang="ts" setup>
import type { AppConfig } from '@/server/utils/config';
import QRCode from 'qrcode';
const { call } = useApi();

// ---- 網頁使用資料 ----
const appConfig = ref<AppConfig | null>(null);
const operator = ref(import.meta.client ? sessionStorage.getItem('adminOperator') ?? '' : '');
const today = new Date();
type Tab = 'catalog' | 'settings';
const tab = ref<Tab>('catalog');
const ACTION: Record<string, string> = { CREATE: '新增', UPDATE: '修改', DELETE: '刪除' };
const ok = ref('');
const err = ref({ message: '', stack: '' });
const showErrStack = ref(false);
// ---- 共用資料 ----
const employees = ref<any[]>([]);
const newEmp = reactive({ empNo: '', name: '', effectiveDate: ymd(today), endDate: '', remark: '', pin: '' });
const empText = ref('');
const serverInfo = ref<{ publicUrl: string; lanUrls: string[]; https: boolean }>({ publicUrl: '', lanUrls: [], https: false });
const settings = reactive({ pinRequired: true, orderModes: 'both' as 'classic' | 'tree' | 'both' });

// 封裝 try/catch，並顯示訊息
const run = async (fn: () => Promise<any>, done = '') => {
  ok.value = '';   
  err.value = { message: '', stack: '' }; 
  try { 
    await fn(); 
    if (done) ok.value = done; 
  } catch (e: any) { 
    //透過 .value 來修改響應式物件內的屬性
    err.value.message = newEmp.empNo + ': ' + (e?.message || '發生錯誤');
    err.value.stack = e?.stack || '';
  }
};
/** 兩段式確認:危險操作(刪除)需按兩次確定 */
const confirm2 = (first: string, second = '再次提醒:這個動作無法復原,確定要執行嗎?') => confirm(first) && confirm(second);

// 向後端請求員工列表
async function loadAll() {
  await run(async () => {   
    employees.value = await call('/api/employees');
    appConfig.value = await call('/api/config');    
  })
}

// 在頁面載入時，向後端請求員工列表
onMounted(async () => {
  try {
    await loadAll();
  } catch (error) {
    console.error('Error fetching data:', error);
  }
});

// 顯示員工列表，依搜尋文字過濾
const shownEmployees = computed(() =>
  employees.value.filter((e) =>
    (!empText.value || `${e.empNo}${e.name}${e.remark}`.includes(empText.value))));

// 新增員工
const addEmp = () => run(async () => {
  await call('/api/employees', { 
      method: 'POST', 
      body: { ...newEmp, endDate: newEmp.endDate || undefined, remark: newEmp.remark || undefined } 
  });
  Object.assign(newEmp, { empNo: '', name: '', endDate: '', remark: '', pin: '' }); 
  await loadAll();
}, '員工已新增');

// 更新員工資料，並重新載入員工列表
const patchEmp = (e: any, body: any, done = '') => run(async () => { 
  await call('/api/employees/' + e.id, { method: 'PATCH', body }); 
  await loadAll(); 
}, done);

// 設定員工啟用/停用日期
const editDates = (e: any) => {
  const eff = prompt(`${e.name} 的生效日期(YYYY-MM-DD)`, e.effectiveDate);
  if (eff === null) return;
  const end = prompt('失效日期(YYYY-MM-DD,留空 = 沒有期限)', e.endDate ?? '');
  if (end === null) return;
  patchEmp(e, { effectiveDate: eff, endDate: end.trim() || null }, '日期已更新');
};

/** 個別 PIN 設定:'' = 跟隨公司設定,'on' = 需要 PIN,'off' = 免 PIN */
const pinMode = (e: any) => (e.pinRequired === null || e.pinRequired === undefined ? '' : e.pinRequired ? 'on' : 'off');
const setPinMode = (e: any, v: string) =>
  patchEmp(e, { pinRequired: v === '' ? null : v === 'on' }, `${e.name} 的 PIN 驗證已改為「${ v === 'on' ? '需要 PIN' : '免 PIN'}」`);
// 重設員工 PIN
const resetPin = (e: any) => {
  const pin = prompt(`為 ${e.name} 設定新的 PIN(4~8 位數字)`);
  if (pin) run(async () => { 
    await call(`/api/employees/${e.id}/pin`, { method: 'PUT', body: { pin } }); 
    await loadAll(); 
  }, `${e.name} 的 PIN 已重設`);
};

// ---------- QR code 登入卡 ----------
// PIN 在資料庫只存雜湊,無法還原成 QR,所以 QR 內放的是每位員工獨立的「登入金鑰」(可重新產生,舊的立即失效)
const qr = reactive<{ open: boolean; cards: any[]; single: any }>({ open: false, cards: [], single: null });
function baseUrl() {
  const s = serverInfo.value;
  if (s.publicUrl) return s.publicUrl.replace(/\/$/, '');
  return ['localhost', '127.0.0.1'].includes(location.hostname) ? s.lanUrls[0] ?? location.origin : location.origin;
}
async function buildCards(ids: number[] | undefined, regenerate: boolean) {
  const list = await call<any[]>('/api/employees/qr-keys', { method: 'POST', body: { ids, regenerate } });
  qr.cards = await Promise.all(list.map(async (c) => ({ 
    ...c, 
    url: `${baseUrl()}/?k=${c.key}`, 
    img: await QRCode.toDataURL(`${baseUrl()}/?k=${c.key}`, 
    { width: 240, margin: 1 }) 
  })));
  await loadAll();
}
const showQr = (e: any) => run(async () => { 
  qr.single = e; 
  await buildCards([e.id], false); 
  qr.open = true; 
});
const regenQr = () => {
  if (!confirm2('重新產生後,這位員工原本的 QR code 會立刻失效。繼續嗎?')) return;
  run(async () => { await buildCards([qr.single.id], true); }, 'QR code 已重新產生');
};
const printCards = () => window.print();

// 刪除員工
const delEmp = (e: any) => run(async () => {
  if (!confirm(`確定要刪除員工 ${e.empNo} ${e.name} 嗎？`)) return;
  ok.value = ''; err.value = { message: '', stack: '' };
  await call(`/api/employees/${e.id}`, { method: 'DELETE' });
  await loadAll();
  }, '員工已刪除');

</script>
<template>
  <AppHeader />
  <div v-if="ok" class="msg ok">{{ ok }}</div>
  <div v-if="err.message" class="msg err">{{ err.message }}</div>
  <div v-if="err.stack"   class="msg err">{{ appConfig?.showErrStack ? err.stack : '' }}</div>
  <div class="row" style="justify-content: space-between; margin-bottom: 14px">
    <div class="chips">
      <button class="chip" :class="{ on: tab === 'catalog' }" @click="tab = 'catalog'">員工</button>
      <button class="chip" :class="{ on: tab === 'settings' }" @click="tab = 'settings'">設定</button>
    </div>
    <span class="row"><span class="muted">操作人:{{ operator }}</span><button class="btn ghost sm"
        @click="">登出</button></span>
  </div>

  <section v-show="tab === 'catalog'">
    <div class="panel">
      <h2>員工(生效日期 ≤ 今天 ≤ 失效日期 )</h2>
      <div class="row" style="margin-bottom: 10px">
        <input v-model="newEmp.empNo" placeholder="員工編號" style="width: 110px" /><input v-model="newEmp.name"
          placeholder="姓名" style="width: 110px" />
        <label>生效 <input v-model="newEmp.effectiveDate" type="date" /></label>
        <label>失效 <input v-model="newEmp.endDate" type="date" /></label>
        <input v-model="newEmp.remark" placeholder="備註" />
        <input v-model="newEmp.pin" type="password" inputmode="numeric" maxlength="8" placeholder="初始 PIN(4~8 位數字)" />
        <button class="btn" :disabled="!newEmp.empNo || !newEmp.name || newEmp.pin.length < 4"
          @click="addEmp">新增員工</button>
      </div>
      <div class="row" style="margin-bottom: 10px">
        <input v-model="empText" type="text" placeholder="搜尋員工編號/姓名/備註" style="width: 300px" />
        <button class="btn sm" @click="loadAll()">重新整理</button>
      </div>
      <div style="overflow-x: auto">
        <table>
          <thead>
            <tr>
              <th>編號</th>
              <th>姓名</th>
              <th>生效</th>
              <th>失效</th>
              <th>狀態</th>
              <th>PIN</th>
              <th>PIN 驗證</th>
              <th>備註</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in shownEmployees" :key="e.id">
              <td>{{ e.empNo }}</td>
              <td>{{ e.name }}</td>
              <td>{{ e.effectiveDate }}</td>
              <td>{{ e.endDate ?? '—' }}</td>
              <td><span class="tag" :class="e.status === 'ACTIVE' ? 'on' : 'off'">{{ e.statusLabel }}</span></td>
              <td>{{ e.hasPin ? '已設定' : '未設定' }}</td>
              <td>
                <select :value="pinMode(e)" style="padding: 2px 6px" @change="setPinMode(e, ($event.target as HTMLSelectElement).value)">                                    
                  <option value="on">需要 PIN</option>
                  <option value="off">免 PIN</option>
                </select>
              </td>
              <td>{{ e.remark }}</td>
              <td style="white-space: nowrap">
                <button class="btn ghost sm" @click="showQr(e)">QR</button>
                <button class="btn ghost sm" @click="resetPin(e)">重設 PIN</button>
                <button class="btn ghost sm" @click="editDates(e)">改日期</button>
                <button class="btn ghost sm" @click="patchEmp(e, { active: !e.active })">{{ e.active ? '停用' : '啟用' }}</button>
                <button class="btn danger sm" @click="delEmp(e)">刪除</button>
              </td>
            </tr>
            <tr v-if="!shownEmployees.length">
              <td colspan="10" class="muted">沒有員工。</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- ============ 設定 ============ -->
  <section v-show="tab === 'settings'">
    <div class="panel">
      <h2>員工 PIN 驗證(公司預設)</h2>
    </div>
  </section>

  <!-- QR code 登入卡(可列印) -->
  <div v-if="qr.open" class="qr-overlay">
    <div class="qr-box">
      <div class="row no-print" style="justify-content: space-between; margin-bottom: 10px">
        <b>QR code 登入卡</b>
        <span class="row">
          <button v-if="qr.single" class="btn danger sm" @click="regenQr">重新產生(舊的失效)</button>
          <button class="btn sm" @click="printCards">列印</button>
          <button class="btn ghost sm" @click="qr.open = false">關閉</button>
        </span>
      </div>
      <p class="muted no-print" style="margin-top: 0">掃描即可直接登入並進入點餐。QR 等同登入憑證,請交給本人、勿公開張貼。</p>
      <div class="qr-sheet">
        <div v-for="c in qr.cards" :key="c.id" class="qr-card">
          <img :src="c.img" alt="QR code" />
          <div><b>{{ c.name }}</b></div>
          <div class="muted">{{ c.department }}・{{ c.empNo }}</div>
        </div>
      </div>
    </div>
  </div>
</template>