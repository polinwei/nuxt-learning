export default defineEventHandler( async (event) => {    
  const data = await parseBody(event, S.employee);
  console.log('data', data);
  return addEmployee(data);
});