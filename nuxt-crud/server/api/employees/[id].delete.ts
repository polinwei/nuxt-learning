export default defineEventHandler((event) => {
  const id = idParam(event);
  const emp = deleteEmployee(id);
});