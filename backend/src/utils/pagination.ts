export function pagination(page: number, limit: number, total: number) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { page, limit, pageSize: limit, total, totalPages, prev: page > 1 ? page - 1 : null, next: page < totalPages ? page + 1 : null };
}
