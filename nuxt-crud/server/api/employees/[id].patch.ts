export default defineEventHandler(async (event) => patchEmployee(idParam(event), await parseBody(event, S.employeePatch)));
