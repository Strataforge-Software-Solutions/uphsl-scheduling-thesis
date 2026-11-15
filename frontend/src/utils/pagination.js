/** Clamp a requested page and return the visible slice for a client-side list. */
export function paginate(items, requestedPage, requestedPageSize) {
  const rows = Array.isArray(items) ? items : [];
  const size = Number.isFinite(Number(requestedPageSize)) && Number(requestedPageSize) > 0
    ? Math.floor(Number(requestedPageSize))
    : 1;
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const requested = Number.isFinite(Number(requestedPage)) ? Math.floor(Number(requestedPage)) : 1;
  const currentPage = Math.min(Math.max(1, requested), pageCount);
  const startIndex = (currentPage - 1) * size;
  const endIndex = Math.min(startIndex + size, rows.length);
  return {
    pageCount,
    currentPage,
    startIndex,
    endIndex,
    rows: rows.slice(startIndex, endIndex),
  };
}
