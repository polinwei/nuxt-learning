// 重設員工 PIN(員工忘記時),舊的登入立即失效
export default defineEventHandler(async (event) => setEmployeePin(idParam(event), (await parseBody(event, S.pinBody)).pin));
